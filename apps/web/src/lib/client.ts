import createClient from 'openapi-fetch';
import { browser } from '$app/env';
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { config } from './config';
import type { paths } from '../api';

export const client = createClient<paths>({
	baseUrl: config.apiPath,
	credentials: 'include',
});

const PUBLIC_AUTH_PATHS = [
	'/auth/credentials/login',
	'/auth/credentials/signup',
];

client.use({
	onResponse({ response, schemaPath }) {
		if (response.status !== 401) {
			return response;
		}

		if (!browser || PUBLIC_AUTH_PATHS.includes(schemaPath)) {
			return response;
		}

		void goto(resolve('/(public)/login'), { invalidateAll: true });

		return response;
	},
});
