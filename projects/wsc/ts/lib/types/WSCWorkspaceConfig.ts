import { PackageManagerName } from "@providers/PackageManager";

/**
 * Current `.ws/wsc.json` format version.
 * A workspace with another version is reported as invalid format.
 */
export const WSC_WORKSPACE_CONFIG_VERSION = 1;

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
