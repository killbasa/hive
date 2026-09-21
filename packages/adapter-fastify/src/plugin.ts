import { server } from 'SERVER';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import FastifyStaticPlugin from '@fastify/static';
import {
	createReadableStream,
	getRequest,
	setResponse,
} from '@sveltejs/kit/node';
import fp from 'fastify-plugin';
import { dir } from './dir.js';
import { env } from './env.js';
import { parse_as_bytes } from './utils.js';
import type { IncomingHttpHeaders } from 'node:http';

const origin = ORIGIN;
const prerendered = PRERENDERED;

const protocol_header = env('PROTOCOL_HEADER', '').toLowerCase();
const host_header = env('HOST_HEADER', '').toLowerCase();
const port_header = env('PORT_HEADER', '').toLowerCase();

const body_size_limit = parse_as_bytes(env('BODY_SIZE_LIMIT', '512K'));

if (Number.isNaN(body_size_limit)) {
	throw new Error(
		`Invalid BODY_SIZE_LIMIT: '${env('BODY_SIZE_LIMIT')}'. Please provide a numeric value.`,
	);
}

const asset_dir = `${dir}/client${BASE_PATH}`;

await server.init({
	env: process.env,
	read: (file) => createReadableStream(`${asset_dir}/${file}`),
});

export type FastifyAdapterPluginOptions = {
	prefix?: string;
	csp?: string;
};

export default fp<FastifyAdapterPluginOptions>(async (fastify, options) => {
	await fastify.register(
		async (instance) => {
			// Let the UI handle 404s
			// TODO - Check if this is sane
			instance.setNotFoundHandler(() => {});

			await instance.register(FastifyStaticPlugin, {
				root: join(dir, 'client', BASE_PATH),
				etag: true,
				preCompressed: true,
				wildcard: false,
				setHeaders: (res, pathname) => {
					if (pathname.includes('/immutable/') && res.statusCode === 200) {
						res.header('Cache-Control', 'public,max-age=31536000,immutable');
					}
				},
			});

			// Server routes
			instance.addHook('onRequest', async (req, res) => {
				if (req.routeOptions.url) {
					return;
				}

				let request: Request;

				try {
					request = getRequest({
						base: origin || get_origin(req.headers),
						request: req.raw,
						bodySizeLimit: body_size_limit,
					});
				} catch (err) {
					instance.log.error(err);

					res.status((err as { status?: number }).status ?? 400);
					return await res.send('Invalid request body');
				}

				const response = await server.respond(request, {
					platform: { req: req.raw },
					getClientAddress: () => req.ip,
				});

				if (options.csp) {
					res.header('Content-Security-Policy', options.csp);
				}

				setResponse(res.raw, response);
			});

			const prerenderedPath = join(dir, 'prerendered');
			if (existsSync(prerenderedPath)) {
				await fastify.register(FastifyStaticPlugin, {
					root: prerenderedPath,
					etag: true,
					preCompressed: true,
					serve: false,
					extensions: ['html'],
					decorateReply: false,
					wildcard: false,
				});

				// Prerendered routes
				fastify.addHook('onRequest', (req, res, done): void => {
					const { url } = req;

					if (prerendered.has(url)) {
						if (options.csp) {
							res.header('Content-Security-Policy', options.csp);
						}

						if (url.endsWith('/')) {
							res.sendFile(`${url}index.html`, prerenderedPath);
						} else {
							res.sendFile(`${url}.html`, prerenderedPath);
						}

						return;
					}

					const location = url.at(-1) === '/' ? url.slice(0, -1) : `${url}/`;

					if (prerendered.has(location)) {
						res.redirect(location, 308);
						return;
					}

					done();
				});
			}
		},
		{ prefix: options.prefix },
	);
});

function normalise_header(
	name: string | undefined,
	value: string | string[] | undefined,
): string | undefined {
	if (!name) return undefined;
	if (Array.isArray(value)) {
		if (value.length === 0) return undefined;
		if (value.length === 1) return value[0];
		throw new Error(
			`Multiple values provided for ${name} header where only one expected: ${value}`,
		);
	}
	return value;
}

function get_origin(headers: IncomingHttpHeaders): string {
	const protocol = decodeURIComponent(
		normalise_header(protocol_header, headers[protocol_header]) || 'https',
	);

	// this helps us avoid host injections through the protocol header
	if (protocol.includes(':')) {
		throw new Error(
			`The ${protocol_header} header specified ${protocol} which is an invalid because it includes \`:\`. It should only contain the protocol scheme (e.g. \`https\`)`,
		);
	}

	const host =
		normalise_header(host_header, headers[host_header]) ||
		normalise_header('host', headers.host);
	if (!host) {
		const header_names = host_header
			? `${host_header} or host headers`
			: 'host header';
		throw new Error(
			`Could not determine host. The request must have a value provided by the ${header_names}`,
		);
	}

	const port = normalise_header(port_header, headers[port_header]);
	if (port && Number.isNaN(+port)) {
		throw new Error(
			`The ${port_header} header specified ${port} which is an invalid port because it is not a number. The value should only contain the port number (e.g. 443)`,
		);
	}

	return port ? `${protocol}://${host}:${port}` : `${protocol}://${host}`;
}
