import { CoreModulesShape } from "@kamie-oss/core";

/**
 * The daemons module and its actions.
 *
 * Part of the WSC_MODULES declaration (@data/cli 50-modules.ts) given to CLI.init().
 */
export const WSC_DAEMONS_MODULE = {
	daemons: {
		description: "Manage WSC daemoned tools",
		aliases: ["d"],
		actions: {
			list: {
				description: "List all daemons ad their status ",
				aliases: ["l"]
			}
		}
	}
} as const satisfies CoreModulesShape;
