import type { PackageManagerNames } from "@data";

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
};

/**
 * Name declared by a package manifest (package.json for pnpm).
 * - missing: no manifest file;
 * - invalid: unreadable manifest, or no non-empty string `name`.
 */
export type PackageManagerManifestName =
	| { ok: true; file: string; name: string }
	| { ok: false; file: string; reason: "missing" | "invalid" };
