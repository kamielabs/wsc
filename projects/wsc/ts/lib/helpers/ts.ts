/**
 * Distributive Object.entries().
 *
 * Unlike the standard mapped type, this helper preserves
 * entry typing for union object types.
 */
type ObjectEntry<T> =
	T extends object
	? {
		[K in keyof T]: [K, T[K]]
	}[keyof T]
	: never;

export const objectEntries = <T extends object>(
	obj: T
): Array<ObjectEntry<T>> => {
	return Object.entries(obj) as Array<ObjectEntry<T>>;
};

type ObjectKey<T> =
	T extends object
	? keyof T
	: never;

export const objectKeys = <T extends object>(
	obj: T
): Array<ObjectKey<T>> => {
	return Object.keys(obj) as Array<ObjectKey<T>>;
};

type ObjectValue<T> =
	T extends object
	? T[keyof T]
	: never;

export const objectValues = <T extends object>(
	obj: T
): Array<ObjectValue<T>> => {
	return Object.values(obj) as Array<ObjectValue<T>>;
};
