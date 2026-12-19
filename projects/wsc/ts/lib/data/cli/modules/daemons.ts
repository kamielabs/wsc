import { CoreModulesShape } from "@kamie-oss/core";

/**
 * WSC modules and their actions, given to CLI.init(). Hooks are registered in @app 10-bootstrap.ts.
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
