import { defineConfig } from 'tsdown';
import type { UserConfig } from 'tsdown';

const options: UserConfig = {
	unbundle: false,
	clean: true,
	dts: false,
	format: ['esm'],
	minify: false,
	shims: false,
	sourcemap: true,
	target: 'esnext',
	treeshake: true,
	outDir: 'dist',
	tsconfig: './tsconfig.json',
	deps: {
		alwaysBundle: ['@hive/common'],
		neverBundle: true,
	},
	env: {
		NODE_ENV: process.env.NODE_ENV ?? 'production',
		TESTING: 'false',
		// biome-ignore lint/style/noNonNullAssertion: safe
		npm_package_version: process.env.npm_package_version!,
		DISABLE_AUTODL: 'false',
	},
};

const entry: string[] = [
	'src/main.ts', //
	'!src/**/*.spec.ts',
	'!src/**/*.spec-util.ts',
];

if (process.env.NODE_ENV === 'development') {
	entry.push(
		'src/routes.ts', //
		'src/server.ts',
	);
}

export default defineConfig({
	...options,
	entry,
});
