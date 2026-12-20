import { CoreModulesShape } from "@kamie-oss/core";
import {
	WSC_CONFIG_MODULE,
	WSC_DAEMONS_MODULE,
	WSC_WORKSPACES_MODULE
} from "@cli/init/modules";

/**
 * WSC modules and their actions, given to CLI.init(). One file per module in @cli/init/modules, merged here. Hooks are registered in @app 10-bootstrap.ts.
 */
export const WSC_MODULES = {
	...WSC_CONFIG_MODULE,
	...WSC_WORKSPACES_MODULE,
	...WSC_DAEMONS_MODULE
} as const satisfies CoreModulesShape;
