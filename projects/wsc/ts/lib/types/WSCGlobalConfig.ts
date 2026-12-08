

type GlobalConfigEntryBase = {
	name: string;
	env: string;
	default: string | number | boolean;
	file?: string | number | boolean | undefined;
}

export type GlobalConfigEntry =
	| (GlobalConfigEntryBase & {
		source: "stage";
		group?: never;
	})
	| (GlobalConfigEntryBase & {
		source: "globals";
		group: string;
	})

export type GlobalConfigEntries = GlobalConfigEntry[];

