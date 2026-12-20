import { CoreModulesShape } from "@kamie-oss/core";

/* 
 * NOTE: config module works by target scope , its not only core, it holds:
 * - target [global]: WSC Core/Global settings,
 * - target [workspace]: WSC current workspace settings,
 * - target [project]: WSC current project settings
 */

/**
 * The config module and its actions.
 *
 * Part of the WSC_MODULES declaration (@cli/init 60-modules.ts) given to CLI.init().
 */
export const WSC_CONFIG_MODULE = {
	config: {
		description: "Configure WSC Core",
		aliases: ["cfg", "settings"],
		actions: {
			show: {
				description: "Show Current WSC Configuration",
				aliases: ["s", "get"],
				argsHint: ["[setting]"]
			},
			set: {
				description: "Update Persistent WSC Setting",
				argsHint: ["<key> <value>"]
			},
			reset: {
				description: "Reset settings to default of current target"
			}
		}
	}
} as const satisfies CoreModulesShape;

