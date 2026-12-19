import { CoreModulesShape } from "@kamie-oss/core";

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

