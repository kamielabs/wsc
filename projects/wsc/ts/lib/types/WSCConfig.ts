/**
 * One displayable configuration setting, whatever its source
 * (JSON file flattened with dotted keys, env file...).
 */
export type ConfigEntry = {
	/** Dotted key path, e.g. "paths.projects". */
	key: string;
	/** Value rendered as text (JSON for non-string values). */
	value: string;
};

export type ConfigEntries = ConfigEntry[];
