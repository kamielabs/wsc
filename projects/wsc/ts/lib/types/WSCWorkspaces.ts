import type { GitignoreReport, WSCWorkspaceConfig } from "@types";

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
	| "workspaceInitNotEmpty";

export type WSInitResult =
	| { ok: true; root: string; config: WSCWorkspaceConfig; created: string[] }
	| { ok: false; event: WSInitErrorEvent; value: string };

/**
 * Workspace health check result.
 */
export type WSCheckResult = {
	root: string;
	gitignore: GitignoreReport[];
};
