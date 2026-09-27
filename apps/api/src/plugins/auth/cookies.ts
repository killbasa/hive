import { Time } from '@hive/common';
import type { CookieSerializeOptions } from '@fastify/cookie';

export const sessionCookie = {
	secure: 'auto',
	sameSite: 'strict',
	httpOnly: true,
	path: '/',
	maxAge: Time.Day * 30,
} satisfies CookieSerializeOptions;

export const clearSessionCookie = {
	path: sessionCookie.path,
} satisfies CookieSerializeOptions;
