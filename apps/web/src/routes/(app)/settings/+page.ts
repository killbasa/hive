import { error } from '@sveltejs/kit';
import { client } from '#lib/client.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, depends }) => {
	depends('state:settings');

	const [version, user, settings, apikeys] = await Promise.all([
		client.GET('/version', { fetch }),
		client.GET('/users/me', { fetch }),
		client.GET('/settings/', { fetch }),
		client.GET('/auth/apikeys/', { fetch }),
	]);

	if (
		version.data === undefined ||
		user.data === undefined ||
		settings.data === undefined ||
		apikeys.data === undefined
	) {
		error(500, 'Failed to load settings');
	}

	return {
		version: version.data,
		user: user.data,
		settings: settings.data,
		apikeys: apikeys.data.apikeys,
	};
};
