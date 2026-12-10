import type { ExclusionListEntry, ExclusionReport, ExclusionSyncReport, WSCWorkspaceConfig } from "@types";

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
	/** Validate only: nothing is created, `created` is empty. */
	dryRun: boolean;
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
 * Synchronization of the WSC blocks of the workspace exclusion files.
 * Nothing is written when one file has invalid markers.
 */
export type WSExclusionsSyncResult =
	| { ok: true; root: string; reports: Extract<ExclusionSyncReport, { ok: true }>[] }
	| { ok: false; event: "versionControlExclusionsUnsupported"; value: string }
	| { ok: false; event: "exclusionsSyncInvalidMarkers"; value: string };

/**
 * Change of the workspace exclusions (`.ws/wsc.json`), values as typed by the user.
 *
 * - set: severity of a builtin (error|warning|off, the builtin one resets it)
 *   or of a custom exclusion (error|warning).
 * - add: new custom exclusion.
 * - remove: custom exclusion, or override of a builtin (back to its severity).
 */
export type WSExclusionChange =
	| { kind: "set"; name: string; severity: string }
	| { kind: "add"; name: string; directory: boolean; severity: string }
	| { kind: "remove"; name: string };

export type WSExclusionChangeDoneEvent =
	| "exclusionSetDone"
	| "exclusionResetDone"
	| "exclusionAddDone"
	| "exclusionRemoveDone";

export type WSExclusionChangeErrorEvent =
	| "exclusionNotFound"
	| "exclusionAlreadyExists"
	| "exclusionIsBuiltin"
	| "exclusionBuiltinNotRemovable"
	| "exclusionCustomOff"
	| "exclusionInvalidName"
	| "exclusionInvalidSeverity"
	| "workspaceConfigInvalid";

/**
 * Exclusions change result: `.ws/wsc.json` is written only when ok.
 * Every event takes `{name}`, `{value}` (severity) and `{file}` placeholders.
 */
export type WSExclusionChangeResult =
	| { ok: true; event: WSExclusionChangeDoneEvent; name: string; value: string; file: string }
	| { ok: false; event: WSExclusionChangeErrorEvent; name: string; value: string; file: string };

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
