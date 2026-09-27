/** biome-ignore-all lint/suspicious/noExplicitAny: magic */
export function throttle<T extends (...args: any[]) => any>(
	fn: T,
	delay: number,
): T {
	let timer: ReturnType<typeof setTimeout> | null = null;
	let trailing: { self: unknown; args: Parameters<T> } | null = null;

	const start = (): void => {
		timer = setTimeout(() => {
			timer = null;

			if (trailing !== null) {
				const { self, args } = trailing;
				trailing = null;

				fn.apply(self, args);
				start();
			}
		}, delay);
	};

	return function handle(this: unknown, ...args: Parameters<T>) {
		if (timer !== null) {
			trailing = { self: this, args };
			return;
		}

		fn.apply(this, args);
		start();
	} as T;
}
