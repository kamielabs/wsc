import {
	defaultLogColors,
	defaultLogEnabled,
	defaultLogFile,
	defaultLogLevel,
	defaultLogScope,
	defaultLogShowLevel,
	defaultLogShowPhase,
	defaultLogShowScope,
	defaultLogShowTimestamp,
	GlobalConfigEnv
} from "@data";
import { CoreGlobalsShape } from "@kamie-oss/core";

/**
 * Globals of the log group: settings of the WSC logger on the log channel.
 *
 * Part of the WSC_GLOBALS declaration (@cli/init 50-globals.ts) given to CLI.init().
 */
export const WSC_LOG_GLOBALS = {
	log: {
		enabled: {
			env: GlobalConfigEnv.logEnabled,
			default: defaultLogEnabled,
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
			default: defaultLogLevel,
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
			default: defaultLogScope,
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
			default: defaultLogColors,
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
			default: defaultLogShowTimestamp,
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
			default: defaultLogShowLevel,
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
			default: defaultLogShowScope,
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
			default: defaultLogShowPhase,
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
