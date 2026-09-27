import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { StatusEvent } from '@hive/common';
import { eq } from 'drizzle-orm';
import { videos } from '../../db/schema.js';
import { db } from '../../db/sqlite.js';
import {
	getVideoMetadata,
	moveVideoAssets,
	VIDEO_DL_PATH,
} from '../../lib/fs/videos.js';
import { downloadVideo } from '../../lib/ytdlp/videos.js';
import { server } from '../../server.js';
import type { DownloaderVideoTask, TaskHandler } from '../types.js';

export const downloadControllers: Map<string, AbortController> = new Map();

async function emitFailure(
	channelId: string,
	videoId: string,
	reason: string,
): Promise<void> {
	let title = videoId;

	try {
		({ title } = await getVideoMetadata(channelId, videoId));
	} catch {
		// fall back to the id if the metadata is unreadable
	}

	server.notifications.emit('status', {
		type: StatusEvent.DownloadFailed,
		channelId,
		videoId,
		title,
		reason,
	});
}

export const handleDownloadVideoTask: TaskHandler<
	DownloaderVideoTask
> = async ({ channelId, videoId, live }) => {
	server.log.info(`downloading video: ${videoId} (live: ${live})`);

	const controller = new AbortController();
	downloadControllers.set(videoId, controller);

	try {
		const result = await downloadVideo(channelId, videoId, {
			live,
			controller,
		});

		if (result.status !== 'ok') {
			await rm(resolve(VIDEO_DL_PATH(channelId, videoId)), {
				recursive: true,
				force: true,
			});

			if (result.status === 'aborted') {
				server.log.info(`download aborted: ${videoId}`);
				return;
			}

			const reason = `yt-dlp exited with code ${result.code}`;
			await emitFailure(channelId, videoId, reason);

			throw new Error(`failed to download video: ${videoId} (${reason})`);
		}

		const mvSuccess = await moveVideoAssets(channelId, videoId);
		if (!mvSuccess) {
			await emitFailure(channelId, videoId, 'failed to move video assets');

			throw new Error(`failed to move video assets: ${videoId}`);
		}

		await db //
			.update(videos)
			.set({ downloadStatus: 'done' })
			.where(eq(videos.id, videoId));

		server.notifications.emit('status', {
			type: StatusEvent.DownloadComplete,
		});

		server.log.info(`downloaded video: ${videoId}`);
	} finally {
		downloadControllers.delete(videoId);
	}
};
