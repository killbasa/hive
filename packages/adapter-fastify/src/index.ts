import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';
import type { AdapterOptions } from '@sveltejs/adapter-node';
import type { Adapter, Builder } from '@sveltejs/kit';

const files = fileURLToPath(new URL('./files', import.meta.url).href);

/** @param {string} str */
function escape_regex(str: string) {
	// TODO replace with `RegExp.escape(str)` when we require Node >= 24
	return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface AdapterFastifyOptions
	extends Omit<AdapterOptions, 'precompress'> {}

export default function adapter(opts: AdapterFastifyOptions = {}): Adapter {
	const { out = 'build', envPrefix = '' } = opts;

	return {
		name: '@killbasa/adapter-fastify',
		async adapt(builder: Builder): Promise<void> {
			const tmp = builder.getBuildDirectory('adapter-fastify');

			rmSync(out, { force: true, recursive: true });
			rmSync(tmp, { force: true, recursive: true });
			mkdirSync(tmp, { recursive: true });

			builder.log.minor('Copying assets');
			const written: string[] = [
				...builder.writeClient(`${out}/client${builder.config.paths.base}`),
				...builder.writePrerendered(
					`${out}/prerendered${builder.config.paths.base}`,
				),
			];

			// a pathname whose extension appears in neither set may be a route segment
			// resolving to a compressed `index.html`, so it must keep its `Vary` header
			const uncompressed_extensions = new Set(
				written.map((file) => extname(file)),
			);

			builder.log.minor('Building server');

			const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
			const server = builder.getServerDirectory();

			const entries = posixify(`${tmp}/entries`);
			builder.copy(files, entries);

			const dir_id = `${entries}/dir.js`;

			const input: Record<string, string> = {
				index: `${entries}/index.js`,
				env: `${entries}/env.js`,
				handler: `${entries}/handler.js`,
			};

			builder.generateServerInstance(`${server}/server.js`);

			const defines: Record<string, string> = {
				UNCOMPRESSED_EXTENSIONS: `new Set(${JSON.stringify([...uncompressed_extensions])})`,
				BASE_PATH: JSON.stringify(builder.config.paths.base),
				APP_PATH: JSON.stringify(builder.getAppPath()),
				PRERENDERED: `new Set(${JSON.stringify(builder.prerendered.paths)})`,
				ORIGIN: JSON.stringify(builder.config.paths.origin) || 'undefined',
				ENV_PREFIX: JSON.stringify(envPrefix),
			};

			const bundle = await rolldown({
				input,
				external: [
					// dependencies could have deep exports, so we need a regex
					...Object.keys(pkg.dependencies || {}).map(
						(d) => new RegExp(`^${d}(\\/.*)?$`),
					),
					// `@opentelemetry/api` is an optional peer dependency of `@sveltejs/kit`,
					// so it's not in `pkg.dependencies` and wouldn't be matched by the regex above.
					// It must stay external so that `instrumentation.server.js` and the SvelteKit
					// runtime share a single instance — see https://github.com/sveltejs/kit/issues/16288
					/^@opentelemetry\/api(\/.*)?$/,
				],
				platform: 'node',
				resolve: {
					conditionNames: ['node'],
				},
				experimental: {
					nativeMagicString: true,
				},
				plugins: [
					{
						// resolve the app's server and manifest, generated above
						name: 'adapter-node-resolve-app',
						resolveId: {
							filter: { id: /^SERVER$/ },
							handler() {
								return `${server}/server.js`;
							},
						},
					},
					{
						// replace build-time constants in the adapter's own entrypoints
						// only, so that identifiers in the app or its dependencies aren't
						// accidentally replaced
						name: 'adapter-node-replace-constants',
						transform: {
							filter: { id: new RegExp(escape_regex(entries)) },
							handler(_code, _id, { magicString }) {
								if (!magicString)
									throw new Error(
										'experimental.nativeMagicString is not enabled',
									);

								for (const [from, to] of Object.entries(defines)) {
									// remove $& and $N substitutions by replacing every $ with $$
									const value = to.replace(/\$/g, '$$$$');
									magicString.replace(new RegExp(`\\b${from}\\b`, 'g'), value);
								}

								return {
									code: magicString,
									map: magicString.generateMap().toString(),
								};
							},
						},
					},
				],
			});

			await bundle.write({
				dir: out,
				format: 'esm',
				sourcemap: true,
				codeSplitting: {
					groups: [
						{
							name: 'dir',
							test: dir_id,
						},
					],
				},
				chunkFileNames(chunk) {
					if (chunk.name === 'dir') return '[name].js';
					return 'server/chunks/[name]-[hash].js';
				},
			});
		},

		supports: {
			read: () => true,
			instrumentation: () => true,
		},
	};
}

function posixify(str: string) {
	return str.replace(/\\/g, '/');
}
