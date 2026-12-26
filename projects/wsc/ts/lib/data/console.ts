import type { OutputListenerLevel } from "@kamie-oss/core";
import type { ConsoleDisplayMode } from "@types";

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
 * Default value of each console setting: used only by the global options
 * (@cli/init globals/console.ts), the single place the defaults are applied.
 * The ConsoleManager has no defaults: it gets every setting from init().
 */
export const defaultConsoleLevel = "info" satisfies OutputListenerLevel;
export const defaultConsoleQuiet = false;
export const defaultConsoleShowLevel = false;
export const defaultConsoleShowTimestamp = false;
export const defaultConsoleShowPhase = false;
export const defaultConsoleDisplayMode = "pretty" satisfies ConsoleDisplayMode;
export const defaultConsoleColors = true;
/** Pretty mode: longest line on which an object or a list is written whole; beyond, it opens (ConsoleManager._pretty). */
export const defaultConsoleMaxWidth = 140;
