import type { ValidatorSchema } from "@providers/Validator";

type GlobalConfigEntryBase = {
	/**
	 * Setting key used by config show/set: the stage option name,
	 * or "group.name" for a global option (console.level, log.level).
	 */
	key: string;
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

/**
 * Raw values of the global configuration file, by environment variable.
 */
export type GlobalConfigValues = Record<string, string>;

/**
 * Validation schemas of one stage.
 *
 * - file: the whole file, strict (unknown variable = error).
 * - env: process environment overrides of managed variables, all optional.
 */
export type GlobalConfigStageSchemas = {
	file: ValidatorSchema<GlobalConfigValues>;
	env: ValidatorSchema<Partial<GlobalConfigValues>>;
};

/**
 * Stages owning a global configuration file.
 */
export type GlobalConfigStageName = "default" | "release";

export type GlobalConfigErrorEvent =
	| "globalConfigUnsupportedStage"
	| "globalConfigInvalidLine"
	| "globalConfigDuplicateKey"
	| "globalConfigUnknownKey"
	| "globalConfigInvalidValue"
	| "globalConfigInvalidEnv";

/**
 * Global configuration validation result.
 */
export type GlobalConfigValidateResult =
	| { ok: true; values: GlobalConfigValues }
	| { ok: false; event: GlobalConfigErrorEvent; file: string; detail: string };

/**
 * Global configuration update result.
 */
export type GlobalConfigSetResult =
	| { ok: true; event: "globalConfigSetDone"; name: string; env: string; value: string; file: string; entries: GlobalConfigEntries }
	| { ok: false; event: "globalConfigSettingNotFound"; name: string; value: string }
	| { ok: false; event: "globalConfigSetInvalidValue"; name: string; value: string }
	| { ok: false; event: GlobalConfigErrorEvent; name: string; value: string; file: string; detail: string };
