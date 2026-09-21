import type { Handle } from '@sveltejs/kit/hooks';

export const authorization: Handle = async ({ event, resolve }) => {
	return await resolve(event);
};
