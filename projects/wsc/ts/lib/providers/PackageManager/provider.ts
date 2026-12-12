import type {
	PackageManagerDependencyBuilds,
	PackageManagerDependencyBuildsSetting,
	PackageManagerDevDependencies,
	PackageManagerManifestField,
	PackageManagerManifestName,
	PackageManagerManifestUpdate,
	PackageManagerName,
	PackageManagerPin,
	PackageManagerProjectInit,
	PackageManagerRunScript,
	PackageManagerRunScriptResult,
	PackageManagerScripts,
	PackageManagerVersion,
	PackageManagerWorkspaceInit
} from "@providers/PackageManager";
import type { ExclusionSet } from "@types";

/**
 * Package Manager Provider
 *
 * Contract between WSC and a workspace/package manager (pnpm, bun, ...).
 * WSC never talks to a package manager directly: every implementation
 * answers this same contract.
 *
 * Design principles:
 * - Synchronous operations, except running scripts.
 * - No business validation (done by WSC managers before calling).
 * - Returns the paths it created, for reporting.
 * - WSC never replaces the package manager: tools run through its scripts.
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
	 * Where dependency build decisions are recorded (for messages).
	 */
	readonly dependencyBuildsSetting: PackageManagerDependencyBuildsSetting;

	/**
	 * Version of the package manager installed on the machine, as run
	 * from `cwd` (a directory outside any workspace gives the installed one).
	 */
	version(cwd: string): Promise<PackageManagerVersion>;

	/**
	 * Reads the package manager pinned by the workspace root manifest. Read only.
	 * The pin makes the package manager switch to that version in the workspace.
	 */
	pin(root: string): PackageManagerPin;

	/**
	 * Expected pin value for `version` (pnpm: "pnpm@<version>").
	 */
	pinFor(version: string): string;

	/**
	 * Reads the dependency build decisions of the workspace at `root`. Read only.
	 */
	dependencyBuilds(root: string): PackageManagerDependencyBuilds;

	/**
	 * Records dependency build decisions at the workspace `root`.
	 * Only adds the missing names: an existing decision is never changed.
	 */
	addDependencyBuilds(root: string, builds: Record<string, boolean>): PackageManagerManifestUpdate;

	/**
	 * Creates the package manager files of a new workspace, pinned to the
	 * given package manager version.
	 *
	 * The workspace root directory already exists.
	 */
	initWorkspace(ctx: PackageManagerWorkspaceInit): string[];

	/**
	 * Creates the package manager files of a new project: its package
	 * manifest, carrying the project name (kept identical to WSC's)
	 * and the toolchain scripts of its language.
	 *
	 * The project root directory already exists.
	 */
	initProject(ctx: PackageManagerProjectInit): string[];

	/**
	 * Reads the name declared by the package manifest of a directory
	 * (workspace root or project). Read only.
	 */
	manifestName(root: string): PackageManagerManifestName;

	/**
	 * Reads one top-level field of the package manifest of a directory. Read only.
	 */
	manifestField(root: string, field: string): PackageManagerManifestField;

	/**
	 * Reads the scripts declared by the package manifest of a directory
	 * (no `scripts` = none). Read only.
	 */
	scripts(root: string): PackageManagerScripts;

	/**
	 * Reads the dev dependencies declared by the package manifest of a
	 * directory (no `devDependencies` = none). Read only.
	 */
	devDependencies(root: string): PackageManagerDevDependencies;

	/**
	 * Declares dev dependencies in the package manifest of a directory.
	 * Only adds the missing names: a declared version is never changed.
	 * Nothing is installed: installing stays the package manager command.
	 */
	addDevDependencies(root: string, devDependencies: Record<string, string>): PackageManagerManifestUpdate;

	/**
	 * Command of a package script chaining other scripts of the same
	 * package, in order, stopping at the first failure
	 * (pnpm: "pnpm run typecheck && pnpm run bundle").
	 */
	scriptSequence(scripts: readonly string[]): string;

	/**
	 * Runs the script of the package at `root`, its output going straight
	 * to the terminal.
	 */
	runScript(request: PackageManagerRunScript): Promise<PackageManagerRunScriptResult>;
}
