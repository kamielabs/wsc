import { CoreLevelLabel, OutputListenerLevel } from "@kamie-oss/core";

export type ConsoleDisplayMode = "pretty" | "raw";

export type ConsoleManagerSettings = {
	colorMode?: boolean;
	displayMode?: ConsoleDisplayMode;

	/**
	 * Minimum level accepted by the WSC console listener.
	 * Applied through Core output listener options.
	 */
	level?: OutputListenerLevel;

	/**
	 * Suppresses every console output.
	 */
	quiet?: boolean;
	showTS?: boolean;
	showLevel?: boolean;
	showPhase?: boolean;

	/**
	 * Pretty mode only: longest line on which an object or a list is written whole.
	 */
	maxWidth?: number;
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

/**
 * Rendering style of a console level.
 */
export type ConsoleLevelStyle = {
	icon: string;
	color: (value: string) => string;
};

/**
 * Plain object rendered by the console (properties, tables).
 */
export type ConsolePlainObject = Record<string, unknown>;

/**
 * The settings ConsoleManager.init() takes: every setting resolved
 * (the global options, defaults included, @cli/init globals/console.ts).
 */
export type ConsoleSettings = Required<ConsoleManagerSettings>;

/**
 * State of the ConsoleManager: created empty, usable once init(settings) ran.
 */
export type ConsoleManagerState =
	| { initialized: false }
	| { initialized: true; settings: ConsoleSettings };
