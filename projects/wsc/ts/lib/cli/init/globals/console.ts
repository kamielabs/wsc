import { GlobalConfigEnv } from "@data";
import { CoreGlobalsShape } from "@kamie-oss/core";

/**
 * Globals of the console group: settings of the WSC console on the default channel.
 *
 * Part of the WSC_GLOBALS declaration (@data/cli 40-globals.ts) given to CLI.init().
 */
export const WSC_CONSOLE_GLOBALS = {
	console: {
		level: {
			env: GlobalConfigEnv.consoleLevel,
			default: "info",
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
			default: false,
			cli: [{
				long: "quiet",
				short: "q",
				value: true
			}]
		},
		showLevel: {
			env: GlobalConfigEnv.consoleShowLevel,
			default: false,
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
			default: false,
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
			default: false,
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
			default: "pretty",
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
			default: true,
			cli: [{
				long: "colors",
				value: true
			}, {
				long: "no-colors",
				value: false
			}]
		}
	}
} as const satisfies CoreGlobalsShape;
