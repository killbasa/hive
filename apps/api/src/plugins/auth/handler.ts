import { eq } from 'drizzle-orm';
import { apikeys, users } from '../../db/schema.js';
import { db } from '../../db/sqlite.js';
import { server } from '../../server.js';
import { verifyApiKey } from './apikey/service.js';
import type { SQL } from 'drizzle-orm';
import type { onRequestAsyncHookHandler } from 'fastify';

export const authHandler: onRequestAsyncHookHandler = async (
	request,
	reply,
) => {
	try {
		const headerApikey = request.headers['x-api-key'];
		if (headerApikey === undefined && request.session.get('user')) {
			return;
		}

		if (typeof headerApikey !== 'string' || headerApikey.length === 0) {
			return await reply.code(401).send();
		}

		const where = await checkApikey(headerApikey);
		if (where === null) {
			return await reply.code(401).send();
		}

		const user = await db.query.users.findFirst({
			where,
			columns: {
				id: true,
				name: true,
			},
		});

		if (!user) {
			return await reply.code(401).send();
		}

		request.session.user = {
			id: user.id,
			name: user.name,
		};
	} catch (err) {
		server.log.error(err);
		await reply.code(401).send();
	}
};

async function checkApikey(apikey: string): Promise<SQL | null> {
	const keyId = apikey.split('.').at(1);
	if (!keyId) {
		return null;
	}

	const storedApikey = await db.query.apikeys.findFirst({
		where: eq(apikeys.id, keyId),
		columns: {
			apikey: true,
			userId: true,
			expires: false,
		},
	});
	if (storedApikey === undefined) {
		return null;
	}

	const isValid = verifyApiKey(apikey, storedApikey.apikey);
	if (!isValid) {
		return null;
	}

	return eq(users.id, storedApikey.userId);
}
