import * as schema from '../src/db/schema.js';
import { db } from './load-db.js';

await db.delete(schema.users);
await db.delete(schema.apikeys);
