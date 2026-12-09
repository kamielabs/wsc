import type { ConfigEntries } from "@types";

/**
 * Flattens a configuration object into dotted key entries.
 *
 * Nested plain objects are walked, any other value is a leaf:
 * strings are kept as is, other values are rendered as JSON.
 */
export const flattenConfig = (config: object, prefix = ""): ConfigEntries => {
	const entries: ConfigEntries = [];

	for (const [name, value] of Object.entries(config)) {
		const key = prefix === "" ? name : `${prefix}.${name}`;
		const leaf: unknown = value;

		if (typeof leaf === "object" && leaf !== null && !Array.isArray(leaf)) {
			entries.push(...flattenConfig(leaf, key));
			continue;
		}

		entries.push({ key, value: typeof leaf === "string" ? leaf : JSON.stringify(leaf) });
	}

	return entries;
};
