import server, { testApikey, testUser } from '../vitest.setup.js';

async function login(): Promise<string> {
	const response = await server.inject({
		method: 'POST',
		url: '/auth/credentials/login',
		payload: { username: testUser.name, password: testUser.password },
	});

	expect(response.statusCode).toBe(200);

	const cookie = response.cookies.find(
		({ name }) => name === server.config.auth.cookie,
	);
	if (cookie === undefined) {
		throw new Error('login did not set a session cookie');
	}

	return cookie.value;
}

describe('authHandler', () => {
	it('should return 401', async () => {
		const response = await server.inject({
			method: 'GET',
			url: '/version',
		});

		expect(response.statusCode).toBe(401);
	});

	it('should return 401 for a malformed api key', async () => {
		for (const apikey of ['test', 'hive.', 'hive.abcd', 'hive.abcd.wrong']) {
			const response = await server.inject({
				method: 'GET',
				url: '/version',
				headers: { 'x-api-key': apikey },
			});

			expect(response.statusCode, `apikey: ${apikey}`).toBe(401);
		}
	});

	it('should return 200 with api key', async () => {
		const response = await server.inject({
			method: 'GET',
			url: '/version',
			headers: { 'x-api-key': testApikey },
		});

		expect(response.statusCode).toBe(200);
	});

	it('should return 200 with session', async () => {
		const sessionId = await login();

		const response = await server.inject({
			method: 'GET',
			url: '/version',
			cookies: { [server.config.auth.cookie]: sessionId },
		});

		expect(response.statusCode).toBe(200);
	});

	it('should reject the session id after logout', async () => {
		const sessionId = await login();

		const logout = await server.inject({
			method: 'POST',
			url: '/auth/logout',
			cookies: { [server.config.auth.cookie]: sessionId },
		});

		expect(logout.statusCode).toBe(200);

		const response = await server.inject({
			method: 'GET',
			url: '/version',
			cookies: { [server.config.auth.cookie]: sessionId },
		});

		expect(response.statusCode).toBe(401);
	});
});
