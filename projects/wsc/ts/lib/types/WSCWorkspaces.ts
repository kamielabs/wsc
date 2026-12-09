import type { ExclusionReport, WSCWorkspaceConfig } from "@types";

/**
 * Workspace initialization request.
 */
export type WSInitRequest = {
	/** Absolute workspace root. */
	root: string;
	name: string;
	/** Projects directory, relative to the workspace root. */
	projectsPath: string;
};

/**
 * Core event keys a workspace initialization can fail with.
 * Every one of them takes a single `{value}` placeholder.
 */
export type WSInitErrorEvent =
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
