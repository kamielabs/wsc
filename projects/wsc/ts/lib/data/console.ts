import type { ConsoleManagerSettings } from "@types";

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
