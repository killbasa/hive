import { server } from '../../server.js';
import { moveChannel } from '../fs/channels.js';
import { YtdlpChannelArgs } from './ChannelArgs.js';
import { ytdlp } from './cli.js';
import { YTDLP_CHANNEL_PATH } from './constants.js';
import type { YtdlpResult } from './cli.js';

export async function downloadChannel(
	id: string,
	options?: {
		controller?: AbortController;
	},
): Promise<YtdlpResult> {
	const args = new YtdlpChannelArgs() //
		.saveJson()
		.saveThumbnails()
		.writeTo(`${YTDLP_CHANNEL_PATH}/thumbnail.%(ext)s`);

	const result = await ytdlp(
		`https://www.youtube.com/channel/${id}`,
		args,
		{
			onError: (line) => {
				server.log.error(line);
			},
		},
		options?.controller?.signal,
	);

	if (result.status !== 'ok') {
		return result;
	}

	const success = await moveChannel(id);
	if (!success) {
		server.log.warn(`failed to move channel assets: ${id}`);
		return { status: 'failed', code: null };
	}

	return result;
}
