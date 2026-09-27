import { dev } from '$app/env';

function getConfig() {
	if (dev) {
		return {
			apiPath: 'http://localhost:3001/api',
			assetsPath: 'http://localhost:3001/assets',
		};
	}

	return {
		apiPath: '/api',
		assetsPath: '/assets',
	};
}

export const config = getConfig();
