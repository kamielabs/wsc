import type { PackageManagerNames } from "@data";
import type { ProcessResult } from "@providers/Process";

/**
 * Supported package managers, persisted in the workspace configuration.
 */
export type PackageManagerName = (typeof PackageManagerNames)[number];

/**
 * Input of PackageManagerProvider.initWorkspace().
 */
export type PackageManagerWorkspaceInit = {
	/** Absolute workspace root. */
	root: string;

	/** Workspace name. */
	name: string;

	/** Projects directory, relative to the workspace root. */
	projectsPath: string;
};

/**
 * Input of PackageManagerProvider.initProject().
 */
export type PackageManagerProjectInit = {
	/** Absolute project root. */
	root: string;

	/** Project name, the same as in `.pj/project.json`. */
	name: string;

	/** Package scripts to declare (toolchain of the project language). */
	scripts: Record<string, string>;
};

/**
 * Name declared by a package manifest (package.json for pnpm).
 * - missing: no manifest file;
 * - invalid: unreadable manifest, or no non-empty string `name`.
 */
export type PackageManagerManifestName =
	| { ok: true; file: string; name: string }
	| { ok: false; file: string; reason: "missing" | "invalid" };

/**
 * Scripts declared by a package manifest (package.json for pnpm).
 * - missing: no manifest file;
 * - invalid: unreadable manifest, or `scripts` is not a record of strings.
 */
export type PackageManagerScripts =
	| { ok: true; file: string; scripts: Record<string, string> }
	| { ok: false; file: string; reason: "missing" | "invalid" };

/**
 * Input of PackageManagerProvider.runScript().
 */
export type PackageManagerRunScript = {
	/** Absolute package directory. */
	root: string;
	/** Script name. */
	script: string;
};

/**
 * Outcome of a script run, with the command line used (for reporting).
 */
export type PackageManagerRunScriptResult = ProcessResult & { command: string };

/**
 * Dev dependencies declared by a package manifest (`devDependencies`).
 * - missing: no manifest file;
 * - invalid: unreadable manifest, or `devDependencies` is not a record of strings.
 */
export type PackageManagerDevDependencies =
	| { ok: true; file: string; devDependencies: Record<string, string> }
	| { ok: false; file: string; reason: "missing" | "invalid" };

/**
 * Result of a package manifest update.
 */
export type PackageManagerManifestUpdate =
	| { ok: true; file: string }
	| { ok: false; file: string; reason: "missing" | "invalid" };
