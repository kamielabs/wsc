import { CoreLevelLabel } from "@kamie-oss/core";

export type ConsoleDisplayMode = "pretty" | "raw";

export type ConsoleManagerSettings = {
	colorMode?: boolean;
	displayMode?: ConsoleDisplayMode;

	/**
	 * Minimum level accepted by the WSC console listener.
	 * Applied through Core output listener options.
	 */
	level?: keyof typeof CoreLevelLabel;

	/**
	 * Suppresses every console output.
	 */
	quiet?: boolean;
	showTS?: boolean;
	showLevel?: boolean;
	showPhase?: boolean;
};

/**
 * Optional result envelope accepted by the WSC console.
 *
 * success: true  → rendered as a success output.
 * success: false → rendered as an error output.
 */
export type PrintableResult = {
	success: boolean;
	data: unknown;
};
