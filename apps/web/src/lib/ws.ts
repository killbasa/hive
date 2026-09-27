import { Time } from '@hive/common';
import { config } from './config';
import { logger } from './logger';
import type { Awaitable } from '@hive/common';

const RECONNECT_BASE_DELAY = Time.Second;
const RECONNECT_MAX_DELAY = Time.Second * 30;

function socketUrl(path: string): URL {
	const url = new URL(`${config.apiPath}${path}`, window.location.href);

	url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';

	return url;
}

export class HiveWebSocket {
	readonly #path: string;

	#socket: WebSocket | null = null;
	#timer: ReturnType<typeof setTimeout> | null = null;
	#attempts = 0;
	#closed = false;

	#openCallback: (() => void) | undefined;
	#closeCallback: (() => void) | undefined;
	#messageCallback: ((event: MessageEvent) => Awaitable<unknown>) | undefined;

	public constructor(path: string) {
		this.#path = path;

		queueMicrotask(() => {
			this.#connect();
		});
	}

	public onOpen(callback: () => void): void {
		this.#openCallback = callback;
	}

	public onClose(callback: () => void): void {
		this.#closeCallback = callback;
	}

	public onMessage<T>(
		callback: (event: MessageEvent<T>) => Awaitable<unknown>,
	): void {
		this.#messageCallback = callback as (
			event: MessageEvent,
		) => Awaitable<unknown>;
	}

	public send<T>(data: T): void {
		this.#socket?.send(JSON.stringify(data));
	}

	public close(): void {
		this.#closed = true;

		if (this.#timer !== null) {
			clearTimeout(this.#timer);
			this.#timer = null;
		}

		this.#socket?.close();
		this.#socket = null;
	}

	#connect(): void {
		if (this.#closed) {
			return;
		}

		const socket = new WebSocket(socketUrl(this.#path));
		this.#socket = socket;

		socket.onopen = () => {
			this.#attempts = 0;
			this.#openCallback?.();
		};

		socket.onclose = () => {
			this.#closeCallback?.();
			this.#reconnect();
		};

		socket.onerror = () => {
			socket.close();
		};

		socket.onmessage = (event) => {
			try {
				const result = this.#messageCallback?.(event);
				void Promise.resolve(result).catch((err: unknown) => {
					logger.error(err);
				});
			} catch (err) {
				logger.error(err);
			}
		};
	}

	#reconnect(): void {
		if (this.#closed || this.#timer !== null) {
			return;
		}

		const delay = Math.min(
			RECONNECT_MAX_DELAY,
			RECONNECT_BASE_DELAY * 2 ** this.#attempts,
		);
		this.#attempts += 1;

		this.#timer = setTimeout(() => {
			this.#timer = null;
			this.#connect();
		}, delay);
	}
}
