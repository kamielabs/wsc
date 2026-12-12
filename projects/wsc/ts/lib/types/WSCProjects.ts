import type { ManifestIssue, TCFile, WSCProjectConfig } from "@types";

/**
 * Core event keys a project configuration load can fail with.
 * Every one of them takes `{file}` and `{detail}` placeholders.
 */
export type PJLoadErrorEvent =
	| "projectConfigMissing"
	| "projectConfigInvalidJson"
	| "projectConfigUnsupportedVersion"
	| "projectConfigUnknownKey"
	| "projectConfigInvalid";

/**
 * Project configuration load result (`.pj/project.json`).
 *
 * `detail`: offending key path or found value, empty when irrelevant.
 */
export type PJLoadResult =
	| { ok: true; root: string; file: string; config: WSCProjectConfig }
	| { ok: false; event: PJLoadErrorEvent; file: string; detail: string };

/**
 * Why a directory of the projects directory is not a valid project.
 * - load: its `.pj/project.json` cannot be loaded (event and detail of the load).
 * - duplicateName: its name is already used by another project (`detail`: that project path).
 */
export type PJListIssue =
	| { kind: "load"; event: PJLoadErrorEvent; detail: string }
	| { kind: "duplicateName"; detail: string };

/**
 * One directory of the projects directory.
 *
 * `path`: relative to the workspace root, "/" separated.
 */
export type PJListEntry =
	| { state: "ok"; path: string; config: WSCProjectConfig }
	| { state: "invalid"; path: string; issue: PJListIssue }
	| { state: "unmanaged"; path: string };

/**
 * Projects of a workspace: every directory of its projects directory.
 * A missing projects directory lists nothing (`exists` false).
 */
export type PJListResult = {
	root: string;
	projectsDir: string;
	exists: boolean;
	entries: PJListEntry[];
};

/**
 * Project creation request, values as typed or chosen by the user.
 */
export type PJInitRequest = {
	name: string;
	type: string;
	/** Package manifest fields of the project language (see ToolchainManager.manifestFields). */
	fields: Record<string, string>;
	/** Package scripts of the project (toolchain of its type, see ToolchainManager.scripts). */
	scripts: Record<string, string>;
	/** Starting files of the project, relative to it (toolchain of its type, see ToolchainManager.projectFiles). */
	files: TCFile[];
	/** Validate only: nothing is created, `created` is empty. */
	dryRun: boolean;
};

/**
 * Core event keys a project creation can fail with.
 * Every one of them takes a single `{value}` placeholder.
 */
export type PJInitErrorEvent =
	| "projectInitInvalidName"
	| "projectInitInvalidType"
	| "projectInitNameTaken"
	| "projectInitNotDirectory"
	| "projectInitNotEmpty";

/**
 * Project creation result. `root`: absolute project directory,
 * `path`: relative to the workspace root, "/" separated.
 */
export type PJInitResult =
	| { ok: true; root: string; path: string; config: WSCProjectConfig; created: string[] }
	| { ok: false; event: PJInitErrorEvent; value: string };

/**
 * Error found on a project by check.
 * - invalid: its configuration cannot be loaded, or its name is duplicated;
 * - outside: the project is not a direct sub-directory of the projects directory;
 * - manifest*: its package manifest does not declare the same name.
 */
export type PJCheckIssue =
	| { kind: "invalid"; issue: PJListIssue }
	| { kind: "outside"; projectsDir: string }
	| ManifestIssue;

/**
 * One checked project. `path`: relative to the workspace root, "/" separated.
 */
export type PJCheckEntry = {
	path: string;
	issues: PJCheckIssue[];
};

/**
 * Projects check: every checked project with its errors, and the
 * directories of the projects directory that are not WSC projects
 * (warnings; listed only when the whole workspace is checked).
 */
export type PJCheckResult = {
	root: string;
	projectsDir: string;
	projects: PJCheckEntry[];
	unmanaged: string[];
};
