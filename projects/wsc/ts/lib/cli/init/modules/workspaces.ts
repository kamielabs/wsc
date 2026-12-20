import { CoreModulesShape } from "@kamie-oss/core";

/**
 * The workspaces module and its actions.
 *
 * Part of the WSC_MODULES declaration (@data/cli 50-modules.ts) given to CLI.init().
 */
export const WSC_WORKSPACES_MODULE = {
	workspaces: {
		description: "Manage the WSC workspace",
		aliases: ["ws"],
		actions: {
			init: {
				aliases: ["i"],
				description: "Create a WSC workspace in the WSC working directory (empty, not managed), named after the directory: shows the plan, asks, then writes",
				options: {
					dryRun: {
						description: "Show the plan, write nothing",
						long: "dry-run",
						short: "n",
						value: true
					}
				}
			},
			check: {
				aliases: ["c"],
				description: "Check the workspace of the target (from the workspace or one of its projects) against what WSC declares: never writes, exit 1 on an error"
			}
		}
	}
} as const satisfies CoreModulesShape;
