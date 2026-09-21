import { format } from 'node:url';

/**
 * Parses the given value into number of bytes.
 */
export function parse_as_bytes(value: string): number {
	const multiplier =
		{
			K: 1024,
			M: 1024 * 1024,
			G: 1024 * 1024 * 1024,
		}[value[value.length - 1]?.toUpperCase()] ?? 1;
	return (
		// biome-ignore lint/suspicious/noDoubleEquals: magic
		Number(multiplier != 1 ? value.substring(0, value.length - 1) : value) *
		multiplier
	);
}

/**
 * Formats the address the server is listening on.
 */
export function format_listening_address(
	path: string | false,
	host: string,
	port: string | false,
	address: import('node:net').AddressInfo | string | null,
) {
	if (path) {
		return path;
	}

	if (address && typeof address === 'object') {
		return format({
			protocol: 'http:',
			hostname: address.address,
			port: address.port,
		});
	}

	return format({
		protocol: 'http:',
		hostname: host,
		port: String(port),
	});
}
