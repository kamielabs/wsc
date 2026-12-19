import { CLISettings } from "@kamie-oss/core";

/**
 * WSC settings, given to CLI.init().
 */
export const WSC_SETTINGS = {
	defaultStageName: "dev"
} as const satisfies CLISettings;
