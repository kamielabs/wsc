import type { OutputListenerLevel } from "@kamie-oss/core";
import type { ConsoleDisplayMode, ConsoleManagerSettings } from "@types";

/**
 * Minimum levels accepted by the WSC console: at most "info" (Core rule,
 * a listener never hides info and above; silence is the quiet setting).
 */
export const ConsoleLevels = ["trace", "debug", "info"] as const satisfies readonly OutputListenerLevel[];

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
