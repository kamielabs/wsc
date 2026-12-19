import { GlobalConfigEnv } from "@data";
import { CoreGlobalsShape } from "@kamie-oss/core";

/**
 * Globals of the wsc group: target, project, yes (script mode).
 *
 * Part of the WSC_GLOBALS declaration (@data/cli 40-globals.ts) given to CLI.init().
 */
export const WSC_WSC_GLOBALS = {
	wsc: {
		target: {
			env: GlobalConfigEnv.target,
			default: "[auto]",
			cli: [{

				long: "global",
				short: "g",
				value: "[global]"
			}, {
				long: "workspace",
				short: "w",
				value: "[workspace]"
			}, {
				long: "target-path",
				short: "t",
				aliases: ["tp"],
				valueHint: "<path>"
			}]
		},
		// Project of the enclosing workspace, by name (projects/<name>).
		project: {
			env: GlobalConfigEnv.project,
			default: "",
			cli: [{
				long: "project",
				short: "p",
				valueHint: "<name>"
			}]
		},
		// Script mode: every change is confirmed without asking.
		yes: {
			env: GlobalConfigEnv.yes,
			default: false,
			cli: [{
				long: "yes",
				short: "y",
				value: true
			}]
		}
	}
} as const satisfies CoreGlobalsShape;
