import { error } from '@sveltejs/kit';
import { client } from '#lib/client.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
	const response = await client.GET('/videos/{videoId}', {
		fetch,
		params: {
			path: { videoId: params.videoId },
		},
	});

	// TODO - Should be able to handle arbitrary streams that aren't in the db
	const video = response.data;
	if (video === undefined) {
		error(404, 'Video not found');
	}

	const channel = await client.GET('/channels/{channelId}', {
		fetch,
		params: {
			path: { channelId: video.channelId },
		},
	});

	if (channel.data === undefined) {
		error(404, 'Channel not found');
	}

	return {
		video,
		channel: channel.data,
	};
};
