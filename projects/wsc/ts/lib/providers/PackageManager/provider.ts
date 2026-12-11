import type { PackageManagerManifestName, PackageManagerName, PackageManagerProjectInit, PackageManagerWorkspaceInit } from "@providers/PackageManager";
import type { ExclusionSet } from "@types";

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
	 * Paths this package manager needs excluded from version control at the
	 * workspace root (neutral: the version control provider translates them).
	 * Required exclusions are checked by WSC, recommended ones only written on init.
	 */
	readonly exclusions: ExclusionSet;

	/**
	 * File name of the package manifest of a workspace root or a project
	 * (e.g. "package.json"), the one carrying its name.
	 */
	readonly manifestFile: string;

	/**
	 * Creates the package manager files of a new workspace.
	 *
	 * The workspace root directory already exists.
	 */
	initWorkspace(ctx: PackageManagerWorkspaceInit): string[];

	/**
	 * Creates the package manager files of a new project: its package
	 * manifest, carrying the project name (kept identical to WSC's).
	 *
	 * The project root directory already exists.
	 */
	initProject(ctx: PackageManagerProjectInit): string[];

	/**
	 * Reads the name declared by the package manifest of a directory
	 * (workspace root or project). Read only.
	 */
	manifestName(root: string): PackageManagerManifestName;
}
