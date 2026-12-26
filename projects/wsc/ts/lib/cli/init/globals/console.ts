import {
	defaultConsoleColors,
	defaultConsoleDisplayMode,
	defaultConsoleLevel,
	defaultConsoleMaxWidth,
	defaultConsoleQuiet,
	defaultConsoleShowLevel,
	defaultConsoleShowPhase,
	defaultConsoleShowTimestamp,
	GlobalConfigEnv
} from "@data";
import { CoreGlobalsShape } from "@kamie-oss/core";

/**
 * Globals of the console group: settings of the WSC console on the default channel.
 *
 * Part of the WSC_GLOBALS declaration (@cli/init 50-globals.ts) given to CLI.init().
 */
export const WSC_CONSOLE_GLOBALS = {
	console: {
		level: {
			env: GlobalConfigEnv.consoleLevel,
			default: defaultConsoleLevel,
			cli: [{
				long: "trace",
				short: "T",
				value: "trace"
			}, {
				long: "debug",
				short: "D",
				value: "debug"
			}, {
				long: "info",
				short: "I",
				value: "info"
			}]
		},
		quiet: {
			env: GlobalConfigEnv.consoleQuiet,
			default: defaultConsoleQuiet,
			cli: [{
				long: "quiet",
				short: "q",
				value: true
			}]
		},
		showLevel: {
			env: GlobalConfigEnv.consoleShowLevel,
			default: defaultConsoleShowLevel,
			cli: [{
				long: "show-level",
				value: true
			}, {
				long: "hide-level",
				value: false
			}]
		},
		showTS: {
			env: GlobalConfigEnv.consoleShowTimestamp,
			default: defaultConsoleShowTimestamp,
			cli: [{
				long: "show-timestamp",
				aliases: ["show-ts"],
				value: true
			}, {
				long: "hide-timestamp",
				aliases: ["hide-ts"],
				value: false
			}]
		},
		showPhase: {
			env: GlobalConfigEnv.consoleShowPhase,
			default: defaultConsoleShowPhase,
			cli: [{
				long: "show-phase",
				value: true
			}, {
				long: "hide-phase",
				value: false
			}]
		},
		displayMode: {
			env: GlobalConfigEnv.consoleDisplayMode,
			default: defaultConsoleDisplayMode,
			cli: [{
				long: "pretty",
				value: "pretty"
			}, {
				long: "raw",
				short: "r",
				value: "raw"
			}]
		},
		colorMode: {
			env: GlobalConfigEnv.consoleColors,
			default: defaultConsoleColors,
			cli: [{
				long: "colors",
				value: true
			}, {
				long: "no-colors",
				value: false
			}]
		},
		// Pretty mode only: raw is plain JSON, whatever the width
		maxWidth: {
			env: GlobalConfigEnv.consoleMaxWidth,
			default: defaultConsoleMaxWidth,
			cli: [{
				long: "max-width",
				valueHint: "<characters>"
			}]
		}
	}
} as const satisfies CoreGlobalsShape;
