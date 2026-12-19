import { defaultLogFile, GlobalConfigEnv } from "@data";
import { CoreGlobalsShape } from "@kamie-oss/core";

/**
 * Globals of the log group: settings of the WSC logger on the log channel.
 *
 * Part of the WSC_GLOBALS declaration (@data/cli 10-globals.ts) given to CLI.init().
 */
export const WSC_LOG_GLOBALS = {
	log: {
		enabled: {
			env: GlobalConfigEnv.logEnabled,
			default: true,
			cli: [{
				long: "log",
				value: true
			}, {
				long: "no-log",
				value: false
			}]
		},
		level: {
			env: GlobalConfigEnv.logLevel,
			default: "trace",
			cli: [{
				long: "log-trace",
				value: "trace"
			}, {
				long: "log-debug",
				value: "debug"
			}, {
				long: "log-info",
				value: "info"
			}]
		},
		scope: {
			env: GlobalConfigEnv.logScope,
			default: "app",
			cli: [{
				long: "log-app",
				value: "app"
			}, {
				long: "log-core",
				value: "core"
			}]
		},
		file: {
			env: GlobalConfigEnv.logFile,
			default: defaultLogFile,
			cli: [{
				long: "log-file",
				valueHint: "<path>"
			}]
		},
		colorMode: {
			env: GlobalConfigEnv.logColors,
			default: false,
			cli: [{
				long: "log-colors",
				value: true
			}, {
				long: "log-no-colors",
				value: false
			}]
		},
		showTS: {
			env: GlobalConfigEnv.logShowTimestamp,
			default: true,
			cli: [{
				long: "log-show-timestamp",
				aliases: ["log-show-ts"],
				value: true
			}, {
				long: "log-hide-timestamp",
				aliases: ["log-hide-ts"],
				value: false
			}]
		},
		showLevel: {
			env: GlobalConfigEnv.logShowLevel,
			default: true,
			cli: [{
				long: "log-show-level",
				value: true
			}, {
				long: "log-hide-level",
				value: false
			}]
		},
		showScope: {
			env: GlobalConfigEnv.logShowScope,
			default: true,
			cli: [{
				long: "log-show-scope",
				value: true
			}, {
				long: "log-hide-scope",
				value: false
			}]
		},
		showPhase: {
			env: GlobalConfigEnv.logShowPhase,
			default: true,
			cli: [{
				long: "log-show-phase",
				value: true
			}, {
				long: "log-hide-phase",
				value: false
			}]
		}
	}
} as const satisfies CoreGlobalsShape;
