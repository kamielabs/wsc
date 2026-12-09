import type { PackageManagerName, PackageManagerWorkspaceInit } from "@providers/PackageManager";
import type { GitignoreSection } from "@types";

/**
 * Package Manager Provider
 *
 * Contract between WSC and a workspace/package manager (pnpm, bun, ...).
 * WSC never talks to a package manager directly: every implementation
 * answers this same contract.
 *
 * Design principles:
 * - Synchronous operations.
 * - No business validation (done by WSC managers before calling).
 * - Returns the paths it created, for reporting.
 */
export interface PackageManagerProvider {

	/**
	 * Package manager identifier, persisted in the workspace configuration.
	 */
	readonly name: PackageManagerName;

	/**
	 * `.gitignore` rules this package manager needs at the workspace root.
	 * Required rules are checked by WSC, recommended ones only written on init.
	 */
	readonly gitignore: GitignoreSection;

	/**
	 * Creates the package manager files of a new workspace.
	 *
	 * The workspace root directory already exists.
	 */
	initWorkspace(ctx: PackageManagerWorkspaceInit): string[];
}
