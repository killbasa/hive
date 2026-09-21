import { sequence } from '@sveltejs/kit/hooks';
import { authentication } from '#hooks/authentication.js';
import { authorization } from '#hooks/authorization.js';
import type { ServerInit } from '@sveltejs/kit/hooks';

export const init: ServerInit = async () => {};

export const handle = sequence(
	authentication, //
	authorization,
);
