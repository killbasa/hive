import { throttle } from './throttle.js';

describe('throttle', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	test('fires on the leading edge', () => {
		const fn = vi.fn();
		const throttled = throttle(fn, 100);

		throttled(1);

		expect(fn).toHaveBeenCalledExactlyOnceWith(1);
	});

	test('replays the last call of a burst', async () => {
		const fn = vi.fn();
		const throttled = throttle(fn, 100);

		for (const value of [1, 2, 3, 4, 5]) {
			throttled(value);
		}

		expect(fn).toHaveBeenCalledExactlyOnceWith(1);

		await vi.advanceTimersByTimeAsync(100);

		expect(fn).toHaveBeenCalledTimes(2);
		expect(fn).toHaveBeenLastCalledWith(5);
	});

	test('does not replay a call that already fired', async () => {
		const fn = vi.fn();
		const throttled = throttle(fn, 100);

		throttled(1);
		await vi.advanceTimersByTimeAsync(500);

		expect(fn).toHaveBeenCalledExactlyOnceWith(1);
	});

	test('fires every call when they are spaced out', async () => {
		const fn = vi.fn();
		const throttled = throttle(fn, 100);

		for (const value of [1, 2, 3]) {
			throttled(value);
			await vi.advanceTimersByTimeAsync(150);
		}

		expect(fn).toHaveBeenCalledTimes(3);
		expect(fn.mock.calls).toStrictEqual([[1], [2], [3]]);
	});

	test('preserves the calling context', () => {
		const fn = vi.fn();
		const target = { throttled: throttle(fn, 100) };

		target.throttled();

		expect(fn.mock.contexts[0]).toBe(target);
	});
});
