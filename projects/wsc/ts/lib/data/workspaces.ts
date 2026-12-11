import type { ExclusionBlockText, ExclusionOverrideSeverity, ExclusionSet, ExclusionSeverity } from "@types";

// Markers identifying WSC managed directories
export const WorkspaceMarker = ".ws";
export const ProjectMarker = ".pj";

// Workspace files and directories
export const WorkspaceConfigFile = "wsc.json";
export const WorkspaceStateDir = ".state";
export const WorkspaceEnvFile = ".env";

/**
 * Current `.ws/wsc.json` format version.
 * A workspace with another version is reported as invalid format.
 */
export const WSC_WORKSPACE_CONFIG_VERSION = 1;

/**
 * Workspace name: usable as a package name.
 */
export const WorkspaceNamePattern = /^[a-z0-9][a-z0-9._-]*$/;

/**
 * Parent of the users home directories: only the current user's one is allowed.
 */
export const UsersHomeRoot = "/home";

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
 * Header of every file WSC creates and keeps an eye on, without comment
 * syntax (each file format adds its own).
 * File content, versioned with the workspace: never translated.
 */
export const ManagedFileHeader = "MANAGED_FILE: WSC — check with \"wsc workspaces check\"";

/**
 * Texts of the block WSC manages in exclusion files (`.gitignore`...).
 * File content, versioned with the workspace: never translated.
 */
export const ExclusionBlock: ExclusionBlockText = {
	label: "WSC managed exclusions",
	header: "Edit with \"wsc vcs exclusions\" then \"wsc vcs exclusions sync\". Lines outside this block are yours.",
	legacyHeaders: [ManagedFileHeader]
};

/**
 * Content of the `.env` created on workspace init.
 */
export const WorkspaceEnvTemplate = `# ${ManagedFileHeader}\n# Workspace environment variables.\n`;

/**
 * Permissions of the workspace `.env` (owner read/write only).
 */
export const WorkspaceEnvMode = 0o600;

/**
 * Exclusions WSC itself requires at the workspace root.
 * Package manager exclusions come from its provider.
 */
export const WorkspaceExclusions: ExclusionSet = {
	title: "WSC: environment files",
	required: [{
		name: ".env",
		directory: false,
		severity: "warning",
		reason: "exclusionReasonEnv"
	}, {
		name: ".env.*",
		directory: false,
		severity: "warning",
		reason: "exclusionReasonEnv"
	}],
	recommended: []
};

/**
 * Common noise never worth versioning.
 */
export const CommonExclusions: ExclusionSet = {
	title: "OS, editors, logs",
	required: [],
	recommended: [
		{ name: ".DS_Store", directory: false },
		{ name: "Thumbs.db", directory: false },
		{ name: "*.swp", directory: false },
		{ name: "*~", directory: false },
		{ name: "*.log", directory: false }
	]
};

/**
 * Exclusions of `.ws/`: WSC internal files only.
 */
export const WorkspaceStateExclusions: ExclusionSet = {
	title: "WSC: local runtime state",
	required: [{
		name: WorkspaceStateDir,
		directory: true,
		severity: "warning",
		reason: "exclusionReasonState"
	}],
	recommended: []
};

/**
 * Exclusion severities, and those a workspace can give to a builtin exclusion.
 */
export const ExclusionSeverities = ["error", "warning"] as const satisfies readonly ExclusionSeverity[];
export const ExclusionOverrideSeverities = ["error", "warning", "off"] as const satisfies readonly ExclusionOverrideSeverity[];

/**
 * Exclusion name: one path segment, no slash, no whitespace ("*" and "?" allowed).
 */
export const ExclusionNamePattern = /^[^/\s]+$/;

/**
 * Title of the block holding the exclusions declared by the workspace.
 */
export const CustomExclusionsTitle = "Workspace: custom exclusions";
