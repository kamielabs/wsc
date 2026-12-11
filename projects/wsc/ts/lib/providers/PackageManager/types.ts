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
