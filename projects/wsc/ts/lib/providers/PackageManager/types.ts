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

	/** Package manager version the workspace is pinned to (see version()). */
	version: string;
};

/**
 * Input of PackageManagerProvider.initProject().
 */
export type PackageManagerProjectInit = {
	/** Absolute project root. */
	root: string;

	/** Project name, the same as in `.pj/project.json`. */
	name: string;

	/** Manifest fields of the project language (e.g. `type: "module"`), after name and private. */
	fields: Record<string, string>;

	/** Package scripts to declare (toolchain of the project language). */
	scripts: Record<string, string>;
};

/**
 * One field of a package manifest. `value`: undefined when absent.
 */
export type PackageManagerManifestField =
	| { ok: true; file: string; value: unknown }
	| { ok: false; file: string; reason: "missing" | "invalid" };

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
 * Version of the package manager installed on the machine.
 * - command: the command that was run, `detail`: why it failed.
 */
export type PackageManagerVersion =
	| { ok: true; version: string }
	| { ok: false; command: string; detail: string };

/**
 * Package manager pinned by a workspace root manifest (pnpm: `packageManager`).
 * `pin`: the declared value ("pnpm@11.10.0"), undefined when absent.
 */
export type PackageManagerPin =
	| { ok: true; file: string; pin: string | undefined }
	| { ok: false; file: string; reason: "missing" | "invalid" };

/**
 * Where a package manager records which dependencies may run their build
 * (install) scripts: file and setting, for messages (pnpm: pnpm-workspace.yaml, allowBuilds).
 */
export type PackageManagerDependencyBuildsSetting = {
	file: string;
	key: string;
};

/**
 * Dependency build decisions of a workspace: name → allowed.
 * - missing: no settings file; invalid: unreadable file or setting.
 */
export type PackageManagerDependencyBuilds =
	| { ok: true; file: string; builds: Record<string, boolean> }
	| { ok: false; file: string; reason: "missing" | "invalid" };

/**
 * Result of a package manifest update.
 */
export type PackageManagerManifestUpdate =
	| { ok: true; file: string }
	| { ok: false; file: string; reason: "missing" | "invalid" };
