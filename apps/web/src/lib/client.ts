import createClient from 'openapi-fetch';
import { config } from './config';
import type { paths } from '../api';

export const client = createClient<paths>({
	baseUrl: config.apiPath,
	credentials: 'include',
});
