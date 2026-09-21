import { Type } from '@fastify/type-provider-typebox';

export const HiveType = {
	Date(): Type.TCodec<Type.TString, Date> {
		return Type.Codec(Type.String({ format: 'date-time' }))
			.Decode((value) => new Date(value))
			.Encode((value) => value.toISOString());
	},
	LiteralUnion<T extends string[]>(
		values: readonly [...T],
	): Type.TUnion<{
		[K in keyof T]: Type.TLiteral<T[K]>;
	}> {
		// biome-ignore lint/suspicious/noExplicitAny: whatever
		return Type.Union(values.map((value) => Type.Literal(value))) as any;
	},
	Nullable<T extends Type.TSchema>(schema: T): Type.TUnion<[Type.TNull, T]> {
		return Type.Union([Type.Null(), schema]);
	},
	ObjectArray<T extends Type.TProperties>(
		properties: T,
	): Type.TArray<Type.TObject<T>> {
		return Type.Array(Type.Object(properties));
	},
};
