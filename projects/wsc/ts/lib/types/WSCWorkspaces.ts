import type { ExclusionListEntry, ExclusionReport, WSCWorkspaceConfig } from "@types";

/**
 * Workspace initialization request.
 */
export type WSInitRequest = {
	/** Directory relative paths are resolved from (WSC working directory). */
	cwd: string;
	/** Workspace root, absolute or relative to cwd. */
	root: string;
	/** Workspace name, defaults to the root directory name. */
	name: string | undefined;
	/** Projects directory, relative to the workspace root. */
	projectsPath: string;
	/** Sandbox root, never exceeded when sandboxed. */
	sandbox: string | undefined;
};

/**
 * Core event keys a workspace initialization can fail with.
 * Every one of them takes a single `{value}` placeholder.
 */
export type WSInitErrorEvent =
	| "workspaceInitOutsideSandbox"
	| "workspaceInitForbiddenPath"
	| "workspaceInitOutsideHome"
	| "workspaceInitInvalidName"
	| "workspaceInitInvalidProjectsPath"
	| "workspaceInitNotDirectory"
	| "workspaceInitAlreadyManaged"
	| "workspaceInitNotEmpty"
	| "versionControlExclusionsUnsupported";

export type WSInitResult =
	| { ok: true; root: string; config: WSCWorkspaceConfig; created: string[] }
	| { ok: false; event: WSInitErrorEvent; value: string };

/**
 * Workspace health check result.
 */
export type WSCheckResult =
	| { ok: true; root: string; exclusions: ExclusionReport[] }
	| { ok: false; event: "versionControlExclusionsUnsupported"; value: string };

/**
 * Effective exclusions of a workspace, with their state.
 */
export type WSExclusionsResult =
	| { ok: true; root: string; entries: ExclusionListEntry[] }
	| { ok: false; event: "versionControlExclusionsUnsupported"; value: string };

/**
 * Core event keys a workspace configuration load can fail with.
 * Every one of them takes `{file}` and `{detail}` placeholders.
 */
export type WSLoadErrorEvent =
	| "workspaceConfigMissing"
	| "workspaceConfigInvalidJson"
	| "workspaceConfigUnsupportedVersion"
	| "workspaceConfigUnknownKey"
	| "workspaceConfigInvalid";

/**
 * Workspace configuration load result (`.ws/wsc.json`).
 *
 * `detail`: offending key path or found value, empty when irrelevant.
 */
export type WSLoadResult =
	| { ok: true; root: string; file: string; config: WSCWorkspaceConfig }
	| { ok: false; event: WSLoadErrorEvent; file: string; detail: string };
