import { rmSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { join } from 'node:path';
import type { Plugin, RolldownOptions } from 'rolldown';

function clearOutput(filepath: string): Plugin {
	return {
		name: 'clear-output',
		buildStart: {
			order: 'pre',
			sequential: true,
			handler() {
				rmSync(filepath, { recursive: true, force: true });
			},
		},
	};
}

const prefixBuiltinModules = (): Plugin => {
	return {
		name: 'prefix-built-in-modules',
		resolveId(source) {
			if (builtinModules.includes(source)) {
				return { id: `node:${source}`, external: true };
			}

			return undefined;
		},
	};
};

const dir_id = join(import.meta.dirname, 'src', 'dir.ts');

const config: RolldownOptions = {
	input: {
		index: 'src/index.ts',
		'adapter-env': 'src/env.ts',
	},
	output: {
		dir: 'files',
		format: 'esm',
		hoistTransitiveImports: false,
		chunkFileNames(chunk) {
			if (chunk.name === 'dir') return '[name].js';
			return 'chunks/[name].js';
		},
		codeSplitting: {
			groups: [
				{
					name: 'dir',
					test: dir_id,
				},
			],
		},
	},
	plugins: [clearOutput('files'), prefixBuiltinModules()],
	// `MANIFEST` and `SERVER` are resolved at adapt time, and `@sveltejs/kit/node`
	// is kept external so that it gets bundled _alongside_ the app's server code
	// (rather than duplicated), see https://github.com/sveltejs/kit/issues/15755
	external: ['MANIFEST', 'SERVER', '@sveltejs/kit/node'],
	platform: 'node',
};

export default config;
