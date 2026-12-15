import type { GlobalConfigEntries } from "@types";

type DeclaredOption = { readonly env: string; readonly default: string | number | boolean };
type DeclaredOptions = Readonly<Record<string, DeclaredOption>>;
// Module globals (help, version...) declare no environment variable.
type DeclaredGlobal = { readonly env?: string; readonly default: string | number | boolean };

/**
 * Lists the settings of the global configuration file:
 * the active stage options, then every global option.
 */
export const globalConfigEntries = (
	stageOptions: DeclaredOptions,
	globals: Readonly<Record<string, Readonly<Record<string, DeclaredGlobal>>>>,
): GlobalConfigEntries => {
	const entries: GlobalConfigEntries = [];

	for (const [name, option] of Object.entries(stageOptions)) {
		entries.push({ source: "stage", key: name, name, env: option.env, default: option.default });
	}

	for (const [group, options] of Object.entries(globals)) {
		for (const [name, option] of Object.entries(options)) {
			if (option.env === undefined) continue;
			entries.push({ source: "globals", key: `${group}.${name}`, name, group, env: option.env, default: option.default });
		}
	}

	return entries;
};
