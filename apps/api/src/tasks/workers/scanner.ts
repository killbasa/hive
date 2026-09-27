import { Worker } from 'bullmq';
import { server } from '../../server.js';
import {
	handleChannelScanTask,
	handleDownloadChannelTask,
} from '../handlers/scanner.js';

let scanner: Worker;

export async function initScannerWorker(): Promise<void> {
	scanner = new Worker(
		server.tasks.scanner.name,
		async (task) => {
			try {
				switch (task.data.type) {
					case 'channel': {
						await handleDownloadChannelTask(task.data);
						return;
					}
					case 'scan': {
						await handleChannelScanTask(task.data);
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

	await scanner.waitUntilReady();
}
