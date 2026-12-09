import type { GitignoreSection } from "@types";

// Markers identifying WSC managed directories
export const WorkspaceMarker = ".ws";
export const ProjectMarker = ".pj";

// Workspace files and directories
export const WorkspaceConfigFile = "wsc.json";
export const WorkspaceStateDir = ".state";
export const WorkspaceEnvFile = ".env";
export const GitignoreFile = ".gitignore";

/**
 * Current `.ws/wsc.json` format version.
 * A workspace with another version is reported as invalid format.
 */
export const WSC_WORKSPACE_CONFIG_VERSION = 1;

/**
 * Keys allowed in `.ws/wsc.json` (file entirely managed by WSC:
 * any other key is an error).
 */
export const WorkspaceConfigKeys = ["version", "name", "packageManager", "paths"] as const;
export const WorkspaceConfigPathsKeys = ["projects"] as const;

/**
 * Workspace name: usable as a package name.
 */
export const WorkspaceNamePattern = /^[a-z0-9][a-z0-9._-]*$/;

/**
 * System paths where a workspace can never be created.
 */
export const ForbiddenPaths = [
	"/",
	"/usr",
	"/etc",
	"/opt",
	"/bin",
	"/sbin",
	"/lib",
	"/lib64",
	"/var",
	"/boot",
	"/dev",
	"/proc",
	"/sys",
	"/run",
	"/tmp"
] as const;

/**
 * Header line of every file WSC creates and keeps an eye on.
 * File content, versioned with the workspace: never translated.
 */
export const ManagedFileHeader = "# MANAGED_FILE: WSC — check with \"wsc workspaces check\"";

/**
 * Content of the `.env` created on workspace init.
 */
export const WorkspaceEnvTemplate = `${ManagedFileHeader}\n# Workspace environment variables.\n`;

/**
 * Permissions of the workspace `.env` (owner read/write only).
 */
export const WorkspaceEnvMode = 0o600;

/**
 * Rules WSC itself requires in the workspace root `.gitignore`.
 * Package manager rules come from its provider.
 */
export const WorkspaceGitignore: GitignoreSection = {
	title: "WSC: environment files",
	required: [{
		pattern: ".env",
		severity: "warning",
		reason: "gitignoreReasonEnv"
	}, {
		pattern: ".env.*",
		severity: "warning",
		reason: "gitignoreReasonEnv"
	}],
	recommended: []
};

/**
 * Common noise never worth versioning.
 */
export const CommonGitignore: GitignoreSection = {
	title: "OS, editors, logs",
	required: [],
	recommended: [
		".DS_Store",
		"Thumbs.db",
		"*.swp",
		"*~",
		"*.log"
	]
};

/**
 * Rules of `.ws/.gitignore`: WSC internal files only.
 */
export const WorkspaceStateGitignore: GitignoreSection = {
	title: "WSC: local runtime state",
	required: [{
		pattern: `${WorkspaceStateDir}/`,
		severity: "warning",
		reason: "gitignoreReasonState"
	}],
	recommended: []
};
