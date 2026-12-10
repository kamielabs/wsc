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
	workspaceConfigLoaded: "Workspace configuration: {file} (name={name} version={version} packageManager={packageManager} versionControl={versionControl} projects={projects})",
	workspaceCheckFile: "Checked: {file}",
	workspaceCheckFileMissing: "Checked: {file} (missing)",
	workspaceCheckHealthy: "Workspace {root} is healthy",
	workspaceCheckWarnings: "Workspace {root} checked with {count} warning(s)",

	// Version control exclusion issues
	exclusionIssueFileMissing: "file missing",
	exclusionIssueMissing: "no matching rule",
	exclusionIssueReincluded: "included again at line {line}",
	exclusionErrorItem: "{file}: \"{pattern}\" ({issue}, {reason})",

	// Version control exclusion reasons
	exclusionReasonEnv: "environment files can hold secrets (passwords, tokens, keys): they would be committed and pushed to the remote",
	exclusionReasonNodeModules: "installed dependencies must never be pushed to a remote repository",
	exclusionReasonState: "local WSC runtime state is machine specific",
	exclusionReasonCustom: "required by the workspace configuration (.ws/wsc.json)",

	// Exclusions list
	exclusionsListRequest: "Exclusions of workspace: {workspace}",
	exclusionsListRoot: "Exclusions of workspace {root}",
	exclusionsSyncFileUnchanged: "{file}: already in sync",
	exclusionsSyncFileCreated: "{file}: created",
	exclusionsSyncFileChanged: "{file}: WSC block updated",
	exclusionsSyncAdded: "  + {pattern}",
	exclusionsSyncRemoved: "  - {pattern}"
} as const satisfies Record<string, string>;
