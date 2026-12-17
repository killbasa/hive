import { authentication } from './authentication';
import type { DeepPartial } from '@hive/common';

class Redirect extends Error {
	public constructor(
		public readonly status: number,
		public readonly location: string,
	) {
		super(`redirect ${status} -> ${location}`);
	}
}

const mocks = vi.hoisted(() => {
	return {
		redirect: vi.fn(),
		resolve: vi.fn(),
	};
});

vi.mock('@sveltejs/kit', () => {
	return {
		redirect: mocks.redirect,
	};
});

vi.mock('$app/paths', () => {
	return {
		resolve: mocks.resolve,
	};
});

function resolveRouteId(id: string): string {
	const stripped = id.replace(/\([^)]*\)/g, '').replace(/\/+/g, '/');
	return `/ui${stripped}`.replace(/\/$/, '') || '/ui';
}

beforeEach(() => {
	mocks.resolve.mockImplementation(resolveRouteId);

	mocks.redirect.mockImplementation(
		(status: number, location: string) => new Redirect(status, location),
	);
});

async function redirectFrom(
	arg: Parameters<typeof authentication>[0],
): Promise<string> {
	try {
		await authentication(arg);
	} catch (err) {
		if (err instanceof Redirect) {
			return err.location;
		}
		throw err;
	}

	throw new Error('expected a redirect');
}

type RouteId = Parameters<typeof authentication>[0]['event']['route']['id'];

function event(
	cookie: string | undefined,
	routeId: RouteId,
): Parameters<typeof authentication>[0] {
	const arg = {
		event: {
			cookies: { get: () => cookie },
			route: { id: routeId },
		},
		resolve: vi.fn(),
	} satisfies DeepPartial<Parameters<typeof authentication>[0]>;

	return arg as never;
}

describe('authentication hook', () => {
	it('should resolve for unauthenticated to login page', async () => {
		const arg = event(undefined, '/(public)/login');

		await authentication(arg);

		expect(arg.resolve).toHaveBeenCalledWith(arg.event);
		expect(mocks.redirect).not.toHaveBeenCalled();
	});

	it('should redirect for unauthenticated to non-login page', async () => {
		// Must be a URL, not the raw route id - a browser cannot follow '/(public)/login'
		await expect(redirectFrom(event(undefined, '/(app)/channels'))) //
			.resolves.toBe('/ui/login');
	});

	it('should redirect for authenticated to login page', async () => {
		await expect(redirectFrom(event('cookie', '/(public)/login'))) //
			.resolves.toBe('/ui');
	});

	it('should resolve all other requests', async () => {
		const arg = event('cookie', '/(app)/channels');

		await authentication(arg);

		expect(arg.resolve).toHaveBeenCalledWith(arg.event);
		expect(mocks.redirect).not.toHaveBeenCalled();
	});
});
