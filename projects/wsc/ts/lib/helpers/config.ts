import type { ConfigEntries, GlobalConfigEntries } from "@types";

type DeclaredOption = { readonly env: string; readonly default: string | number | boolean };
type DeclaredOptions = Readonly<Record<string, DeclaredOption>>;

/**
 * Lists the settings of the global configuration file:
 * the active stage options, then every global option.
 */
export const globalConfigEntries = (
	stageOptions: DeclaredOptions,
	globals: Readonly<Record<string, DeclaredOptions>>,
): GlobalConfigEntries => {
	const entries: GlobalConfigEntries = [];

	for (const [name, option] of Object.entries(stageOptions)) {
		entries.push({ source: "stage", name, env: option.env, default: option.default });
	}

	for (const [group, options] of Object.entries(globals)) {
		for (const [name, option] of Object.entries(options)) {
			entries.push({ source: "globals", name, group, env: option.env, default: option.default });
		}
	}

	return entries;
};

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
