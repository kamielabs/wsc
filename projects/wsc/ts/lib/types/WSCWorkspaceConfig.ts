import type { WSC_WORKSPACE_CONFIG_VERSION } from "@data";
import type { PackageManagerName } from "@providers/PackageManager";
import type { VersionControlName } from "@providers/VersionControl";
import type { RuleOverrides, WorkspaceExclusionsConfig } from "@types";

/**
 * Workspace configuration stored in `.ws/wsc.json`.
 */
export type WSCWorkspaceConfig = {
	version: typeof WSC_WORKSPACE_CONFIG_VERSION;
	name: string;
	packageManager: PackageManagerName;
	versionControl: VersionControlName;
	paths: {
		/** Projects directory, relative to the workspace root. */
		projects: string;
	};
	/** Workspace changes to the version control exclusions (optional). */
	exclusions?: WorkspaceExclusionsConfig | undefined;
	/** Severities set by the developer on rules (optional, see `wsc rules`). */
	rules?: RuleOverrides | undefined;
};
