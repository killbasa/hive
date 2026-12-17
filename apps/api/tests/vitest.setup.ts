import { hash } from 'argon2';
import { apikeys, users } from '../src/db/schema.js';
import { db, initSqlite } from '../src/db/sqlite.js';
import { generateApiKey } from '../src/plugins/auth/apikey/service.js';
import { routes } from '../src/routes.js';
import { buildServer } from '../src/server.js';

const server = await buildServer();
await server.register(routes);

initSqlite();

export const testUser = {
	name: 'test-user',
	password: 'test-password',
};

const [user] = await db
	.insert(users)
	.values([{ name: testUser.name, password: await hash(testUser.password) }])
	.returning();

const generated = generateApiKey();

await db
	.insert(apikeys)
	.values([{ id: generated.kid, userId: user.id, apikey: generated.hashedkey }])
	.execute();

export const testApikey = generated.apikey;

beforeAll(async () => {
	await server.ready();
});

afterAll(async () => {
	await server.close();
});

export default server;
