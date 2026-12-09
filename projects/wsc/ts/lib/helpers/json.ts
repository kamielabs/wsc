/**
 * Plain object guard (not null, not an array).
 */
export const isRecord = (value: unknown): value is Record<string, unknown> => {
	return typeof value === "object" && value !== null && !Array.isArray(value);
};

/**
 * Deep structural equality of JSON-like values
 * (primitives, arrays, plain objects; key order ignored).
 */
export const deepEqual = (a: unknown, b: unknown): boolean => {
	if (a === b) return true;

	if (Array.isArray(a) && Array.isArray(b)) {
		return a.length === b.length && a.every((item, index) => deepEqual(item, b[index]));
	}

	if (isRecord(a) && isRecord(b)) {
		const keys = Object.keys(a);
		return keys.length === Object.keys(b).length
			&& keys.every((key) => Object.hasOwn(b, key) && deepEqual(a[key], b[key]));
	}

	return false;
};
