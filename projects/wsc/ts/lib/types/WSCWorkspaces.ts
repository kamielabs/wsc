import type { ExclusionReport, ManifestIssue, PJCheckResult, RuleRef, TCCheckResult, WSCWorkspaceConfig } from "@types";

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
	/** Package manager version the workspace is pinned to (installed one, see WorkspacesManager.packageManagerVersion). */
	packageManagerVersion: string;
	/** Validate only: nothing is created, `created` is empty. */
	dryRun: boolean;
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
	| { ok: true; root: string; config: WSCWorkspaceConfig; pin: string; created: string[] }
	| { ok: false; event: WSInitErrorEvent; value: string };

/**
 * Workspace health check result.
 */
/**
 * Package manager pin of the workspace root manifest (pnpm: `packageManager`).
 * - missing: no pin, the workspace runs with whatever version is installed (rule workspace.manifest.packageManager);
 * - otherManager: pinned to another package manager than the workspace one (WSC invariant, error).
 */
export type WSPinIssue =
	| { kind: "missing"; file: string; packageManager: string; rule: RuleRef }
	| { kind: "otherManager"; file: string; packageManager: string; pin: string };

export type WSCheckResult =
	| { ok: true; root: string; exclusions: ExclusionReport[]; manifest: ManifestIssue | undefined; pin: WSPinIssue | undefined; projects: PJCheckResult; toolchain: TCCheckResult }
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
