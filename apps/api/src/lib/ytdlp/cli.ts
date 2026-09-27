import { execFile, spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { Time } from '@hive/common';
import { server } from '../../server.js';
import { CLI_PATH, DATA_DIR } from '../constants.js';
import type { Readable } from 'node:stream';
import type { Awaitable, DownloadProgress } from '@hive/common';

export type YtdlpProgress = DownloadProgress;

export type YtdlpArgs = {
	data: string[];
};

export type YtdlpResult =
	| { status: 'aborted' }
	| { status: 'failed'; code: number | null }
	| { status: 'ok' };

// listing every video on a large channel goes well past the 1MB default
const EXEC_MAX_BUFFER = 64 * 1024 * 1024;
const EXEC_TIMEOUT = Time.Minute * 10;

const ProgressStatuses = new Set<YtdlpProgress['status']>([
	'downloading',
	'error',
	'finished',
]);

function buildArgs(urls: string[] | string, args: YtdlpArgs): string[] {
	return [...args.data, ...(typeof urls === 'string' ? [urls] : urls)];
}

function parseDownloadProgress(line: string): YtdlpProgress | null {
	const data = line.trim();

	if (!data.startsWith('{')) {
		if (data !== '') {
			server.log.debug(data);
		}
		return null;
	}

	try {
		const parsed = JSON.parse(data);

		if (!ProgressStatuses.has(parsed?.status)) {
			server.log.debug(`unexpected progress record: ${data}`);
			return null;
		}

		return parsed;
	} catch (e) {
		server.log.error(e);
		return null;
	}
}

async function readLines(
	stream: Readable,
	onLine: (line: string) => Awaitable<void>,
): Promise<void> {
	try {
		const lines = createInterface({ input: stream, crlfDelay: Infinity });

		for await (const line of lines) {
			try {
				await onLine(line);
			} catch (err) {
				server.log.error(err);
			}
		}
	} catch (err) {
		server.log.error(err);
	}
}

export async function ytdlp(
	urls: string[] | string,
	args: YtdlpArgs,
	cb?: {
		onComplete?: (progress: YtdlpProgress) => Awaitable<void>;
		onUpdate?: (progress: YtdlpProgress) => Awaitable<void>;
		onError?: (line: string) => Awaitable<void>;
	},
	signal?: AbortSignal,
): Promise<YtdlpResult> {
	const data = buildArgs(urls, args);

	server.log.debug(`starting process (${new Date().toISOString()})`);
	server.log.debug(`yt-dlp ${data.join(' ')}`);

	const subprocess = spawn(CLI_PATH, data, {
		shell: false,
		detached: false,
		cwd: DATA_DIR,
		signal,
	});

	const logAbort = (): void => {
		server.log.info('aborting yt-dlp...');
	};

	signal?.addEventListener('abort', logAbort, { once: true });

	const exited = new Promise<number | null>((resolve, reject) => {
		subprocess.on('error', (err) => {
			if (signal?.aborted) {
				resolve(null);
			} else {
				reject(err);
			}
		});

		subprocess.on('close', (code) => {
			resolve(code);
		});
	});

	const drained = Promise.all([
		readLines(subprocess.stdout, async (line) => {
			const progress = parseDownloadProgress(line);
			if (progress === null) {
				return;
			}

			if (progress.status === 'downloading') {
				await cb?.onUpdate?.(progress);
			} else if (progress.status === 'finished') {
				await cb?.onComplete?.(progress);
			}
		}),
		readLines(subprocess.stderr, async (line) => {
			await cb?.onError?.(line);
		}),
	]);

	try {
		const code = await exited;

		await drained;

		if (signal?.aborted) {
			return { status: 'aborted' };
		}

		if (code === 0) {
			return { status: 'ok' };
		}

		// 1 is yt-dlp's download error code, not a success
		server.log.error(`yt-dlp exited with code ${code}`);
		return { status: 'failed', code };
	} finally {
		signal?.removeEventListener('abort', logAbort);
	}
}

export async function ytdlpExec(
	urls: string[] | string,
	args: YtdlpArgs,
): Promise<string> {
	const data = buildArgs(urls, args);

	server.log.debug(`starting exec (${new Date().toISOString()})`);
	server.log.debug(`yt-dlp ${data.join(' ')}`);

	return await new Promise((resolve, reject) => {
		execFile(
			CLI_PATH,
			data,
			{ cwd: DATA_DIR, maxBuffer: EXEC_MAX_BUFFER, timeout: EXEC_TIMEOUT },
			(err, stdout) => {
				if (err) {
					reject(err);
					return;
				}

				resolve(stdout);
			},
		);
	});
}
