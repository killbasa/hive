import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import type { Handle } from '@sveltejs/kit/hooks';

export const authentication: Handle = async (request) => {
	const { cookies, route } = request.event;

	const cookie = cookies.get('hive');

	if (cookie === undefined) {
		if (route.id === '/(public)/login') {
			return request.resolve(request.event);
		}

		throw redirect(307, resolve('/(public)/login'));
	}

	if (route.id === '/(public)/login') {
		throw redirect(307, resolve('/(app)'));
	}

	return await request.resolve(request.event);
};
