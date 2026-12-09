import type { CoreLevelLabel } from "@kamie-oss/core";
import type { ConsoleDisplayMode, ConsoleManagerSettings } from "@types";

/**
 * Levels accepted by the WSC console (Core levels).
 */
export const ConsoleLevels = ["trace", "debug", "info", "warning", "error", "fatal"] as const satisfies readonly (keyof typeof CoreLevelLabel)[];

/**
 * Display modes of the WSC console.
 */
export const ConsoleDisplayModes = ["pretty", "raw"] as const satisfies readonly ConsoleDisplayMode[];

/**
 * WSC console settings used until the globals hook applies the resolved ones.
 */
export const ConsoleDefaultSettings: Required<ConsoleManagerSettings> = {
	colorMode: true,
	displayMode: "pretty",
	level: "info",
	quiet: false,
	showTS: false,
	showLevel: true,
	showPhase: false
};
