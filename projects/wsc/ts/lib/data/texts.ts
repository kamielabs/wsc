/**
 * WSC standalone texts (English source).
 *
 * Declared in CLI.init({ texts }) and resolved with tools.i18n.text():
 * translations are loaded from the stage localesDir (e.g. fr.json).
 */
export const WSC_TEXTS = {
	// Globals: working directory and target resolution
	workingDirectoryProcess: "WSC working directory: {path} (process cwd)",
	workingDirectorySandbox: "WSC working directory: {path} (sandbox)",
	targetRequest: "Target request: {target}",
	targetLookup: "Target lookup: {path}",
	targetResolvedGlobal: "Target resolved: [global]",
	targetResolvedWorkspace: "Target resolved: [workspace] {workspace}",
	targetResolvedProject: "Target resolved: [project] {project} (workspace: {workspace})",

	// Module config
	configTargetGlobal: "Target: Global Config",
	configTargetWorkspace: "Target: Workspace Config {file}",

	// Module workspaces: init
	workspaceInitRequest: "Workspace init request: root={root} name={name} projects={projects}",
	workspaceInitCreated: "Created: {path}",
	workspaceInitDone: "Workspace \"{name}\" initialized in {root} ({packageManager})",

	// Module workspaces: check
	workspaceCheckRequest: "Workspace check: {workspace}",
	workspaceConfigLoaded: "Workspace configuration: {file} (name={name} version={version} packageManager={packageManager} projects={projects})",
	workspaceCheckFile: "Checked: {file}",
	workspaceCheckFileMissing: "Checked: {file} (missing)",
	workspaceCheckHealthy: "Workspace {root} is healthy",
	workspaceCheckWarnings: "Workspace {root} checked with {count} warning(s)",

	// Gitignore issues
	gitignoreIssueFileMissing: "file missing",
	gitignoreIssueNoRule: "no rule",
	gitignoreIssueNegated: "re-included by \"!\" at line {line}",
	gitignoreErrorItem: "{file}: \"{pattern}\" ({issue}, {reason})",

	// Gitignore rule reasons
	gitignoreReasonEnv: "environment files can hold secrets (passwords, tokens, keys): they would be committed and pushed to the remote",
	gitignoreReasonNodeModules: "installed dependencies must never be pushed to a git remote",
	gitignoreReasonState: "local WSC runtime state is machine specific"
} as const satisfies Record<string, string>;
