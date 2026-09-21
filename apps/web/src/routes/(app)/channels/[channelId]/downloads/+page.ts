import { client } from '#lib/client.js';
import { getNumberParam, getStringParam } from '#lib/navigation.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url, params, depends }) => {
	depends('state:downloads');

	const response = await client.GET('/videos/', {
		fetch,
		params: {
			query: {
				status: ['none', 'past'],
				type: ['video', 'short', 'stream'],
				downloadStatus: ['pending'],
				channelId: params.channelId,
				search: getStringParam(url, 'search'),
				page: getNumberParam(url, 'page', 1),
			},
		},
	});

	return {
		videos: response.data?.videos ?? [],
		total: response.data?.total ?? 0,
	};
};
