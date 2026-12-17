import { rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { TypeBoxValidatorCompiler } from '@fastify/type-provider-typebox';
import { fastify } from 'fastify';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { DeepPartial } from '@hive/common';
import type { HiveConfig } from '../src/lib/config.js';

const { registerSwagger } = await import(
	// @ts-expect-error - file might not exist
	'../dist/server.mjs'
);
const { routes } = await import(
	// @ts-expect-error - file might not exist
	'../dist/routes.mjs'
);

const server = fastify({
	disableRequestLogging: true,
})
	.withTypeProvider<TypeBoxTypeProvider>()
	.setValidatorCompiler(TypeBoxValidatorCompiler);

const cfg = {
	server: {
		version: process.env.npm_package_version,
	},
} as DeepPartial<HiveConfig>;

server.decorate('config', cfg as HiveConfig);
await registerSwagger(server);
await server.register(routes);
await server.ready();

const doc = server.swagger();
await writeFile('openapi.json', JSON.stringify(doc, null, 2));

await server.close();

// force: these only exist when the dev build emitted them
await Promise.all(
	[
		'dist/routes.mjs',
		'dist/routes.mjs.map',
		'dist/server.mjs',
		'dist/server.mjs.map',
	].map((file) => rm(resolve(file), { force: true })),
);
