/** biome-ignore-all lint/suspicious/noExplicitAny: magic */
export function debounce<T extends (...args: any[]) => unknown>(
	fn: T,
	delay: number,
): T {
	let timeoutId: any;

	return function func(this: unknown, ...args: Parameters<T>) {
		if (timeoutId !== undefined) {
			clearTimeout(timeoutId);
		}

		timeoutId = setTimeout(() => {
			fn.apply(this, args);
		}, delay);
	} as T;
}
