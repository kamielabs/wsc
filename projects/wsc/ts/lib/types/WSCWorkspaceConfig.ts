import type { WSC_WORKSPACE_CONFIG_VERSION } from "@data";
import type { PackageManagerName } from "@providers/PackageManager";

/**
 * Workspace configuration stored in `.ws/wsc.json`.
 */
export type WSCWorkspaceConfig = {
	version: typeof WSC_WORKSPACE_CONFIG_VERSION;
	name: string;
	packageManager: PackageManagerName;
	paths: {
		/** Projects directory, relative to the workspace root. */
		projects: string;
	};
};
