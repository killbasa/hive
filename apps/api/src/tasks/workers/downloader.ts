import { Worker } from 'bullmq';
import { server } from '../../server.js';
import { handleDownloadVideoTask } from '../handlers/downloader.js';

let downloader: Worker;

export async function initDownloaderWorker(): Promise<void> {
	downloader = new Worker(
		server.tasks.downloader.name,
		async (task) => {
			try {
				switch (task.data.type) {
					case 'video': {
						await handleDownloadVideoTask(task.data);
						return;
					}
					default: {
						throw new Error(`Unknown task: ${task.name}`);
					}
				}
			} catch (err) {
				server.log.error(err);
				throw err;
			}
		},
		{
			connection: {
				host: server.config.redis.host,
				port: server.config.redis.port,
				password: server.config.redis.password,
			},
			concurrency: 1,
		},
	);

	await downloader.waitUntilReady();
}
