import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { configDefaults } from 'vitest/config';
import type { CommonServerOptions } from 'vite';

const serverOptions: CommonServerOptions = {
	port: 3000,
	strictPort: true,
};

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			preprocess: vitePreprocess(),
			adapter: adapter({
				out: 'dist',
			}),
			output: {
				bundleStrategy: 'single',
			},
			paths: {
				relative: true,
				base: '/ui',
			},
			compilerOptions: {
				runes: true,
			},
			csp: {
				directives: process.env.IS_CONTAINER
					? {
							'default-src': ['none'], //
							'script-src-elem': ['self', 'unsafe-inline'],
							'script-src': ['self'],
							'style-src': ['self', 'unsafe-inline'],
							'font-src': ['self'],
							'connect-src': ['self'],
							'object-src': ['https://www.youtube.com'],
							'frame-src': ['https://www.youtube.com'],
							'img-src': ['self', 'data:'],
							'media-src': ['self'],
							'manifest-src': ['self'],
							'frame-ancestors': ['self', 'https://www.youtube.com'],
							'upgrade-insecure-requests': true,
						}
					: {
							'default-src': ['none'], //
							'script-src-elem': ['self', 'unsafe-inline'],
							'script-src': ['self'],
							'style-src': ['self', 'unsafe-inline'],
							'font-src': ['self'],
							'connect-src': [
								'self',
								'http://localhost:3001',
								'ws://localhost:3001',
							],
							'object-src': ['https://www.youtube.com'],
							'frame-src': ['https://www.youtube.com'],
							'img-src': ['self', 'data:', 'http://localhost:3001'],
							'media-src': ['self', 'http://localhost:3001'],
							'manifest-src': ['self'],
							'frame-ancestors': ['self', 'https://www.youtube.com'],
							'upgrade-insecure-requests': true,
						},
			},
		}),
	],
	optimizeDeps: {
		entries: ['cron-scheduler', 'openapi-fetch'],
	},
	preview: serverOptions,
	server: serverOptions,
	test: {
		globals: true,
		coverage: {
			provider: 'v8',
			reporter: ['text'],
			exclude: [
				...(configDefaults.coverage.exclude ?? []),
				'./src/lib/components/**',
			],
		},
		clearMocks: true,
		mockReset: true,
	},
});
