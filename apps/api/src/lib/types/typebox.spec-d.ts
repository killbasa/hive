import { Type } from '@fastify/type-provider-typebox';
import { expectTypeOf } from 'vitest';
import { HiveType } from './typebox.js';
import type { Static } from '@fastify/type-provider-typebox';

describe('HiveType', () => {
	it('LiteralUnion creates a union of literals from an array of strings', () => {
		const schema = HiveType.LiteralUnion(['a', 'b', 'c']);
		type SchemaType = Static<typeof schema>;

		expectTypeOf<SchemaType>().toEqualTypeOf<'a' | 'b' | 'c'>();
	});

	it('Nullable creates a union with null', () => {
		const schema = HiveType.Nullable(Type.String());
		type SchemaType = Static<typeof schema>;

		expectTypeOf<SchemaType>().toEqualTypeOf<string | null>();
	});
});
