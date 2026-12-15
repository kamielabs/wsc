/**
 * Freezes a value and everything it holds (objects and arrays), in place.
 * Used to freeze what a run phase produced, like Core freezes its runtime.
 */
export const deepFreeze = <T>(value: T): T => {
	if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
		Object.freeze(value);
		for (const child of Object.values(value)) {
			deepFreeze(child);
		}
	}
	return value;
};
