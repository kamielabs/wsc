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

	// Confirmation (C2): questions end with the accepted answers, "no" by default
	confirmedByYes: "Confirmed by --yes",
	confirmedByUser: "Confirmed by the user",
	confirmWorkspaceInit: "Create workspace \"{name}\" in {root} (projects: {projects}, {pin})? [y/N]",
	confirmExclusionSet: "Set exclusion \"{name}\" to {value} in {file}? [y/N]",
	confirmExclusionAdd: "Add custom exclusion \"{name}\" ({value}) to {file}? [y/N]",
	confirmExclusionRemove: "Remove exclusion \"{name}\" from {file}? [y/N]",
	confirmRuleSet: "Set rule \"{id}\" to {value} in {file}? [y/N]",
	confirmRuleRemove: "Remove the override of rule \"{id}\" (back to {value}) in {file}? [y/N]",
	confirmExclusionsSync: "Apply these changes to {count} file(s)? [y/N]",
	confirmToolchainWorkspace: "Run {capability} on the {count} project(s) of workspace {root} ({projects})? [y/N]",
	confirmProjectInitSetup: "Create project \"{name}\" ({type}) in {path}, and add to the workspace root: {items}? [y/N]",
	confirmProjectInit: "Create project \"{name}\" ({type}) in {path}? [y/N]",
	confirmGlobalConfigSet: "Set {name} ({env}) to \"{value}\" in {file}? [y/N]",
	confirmGlobalConfigReset: "Reset every setting to its default value in {file}? [y/N]",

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
	exclusionReasonBuildOutput: "build outputs are generated from the sources: committing them duplicates the sources and gets out of date",
	exclusionReasonCustom: "required by the workspace configuration (.ws/wsc.json)",

	// Exclusions list
	exclusionsListRequest: "Exclusions of workspace: {workspace}",
	exclusionsListRoot: "Exclusions of workspace {root}",
	exclusionsSyncFileUnchanged: "{file}: already in sync",
	exclusionsSyncFileCreated: "{file}: created",
	exclusionsSyncFileChanged: "{file}: WSC block updated",
	exclusionsSyncAdded: "  + {pattern}",
	exclusionsSyncRemoved: "  - {pattern}",

	// Module projects: init
	projectInitAskName: "Project name:",
	projectInitAskType: "Project type ({choices}) [{default}]:",
	projectInitRequest: "Project init request: name={name} type={type} workspace={workspace}",
	projectInitCreated: "Created: {path}",
	projectInitDryRun: "Dry run: project \"{name}\" ({type}) would be created in {path}, nothing written",
	projectInitDryRunFiles: "Project: would also write {items}",
	projectInitDone: "Project \"{name}\" ({type}) created in {path}",

	// Module projects: list
	projectsListRequest: "Projects of workspace: {workspace}",
	projectsListRoot: "Projects of workspace {root} ({projectsDir})",
	projectsListNoDir: "No projects directory yet: {projectsDir}",
	projectsListEmpty: "No project in {projectsDir}",
	projectStateOk: "ok",
	projectStateUnmanaged: "unmanaged (no .pj/)",
	projectIssueMissing: "invalid: .pj/project.json is missing",
	projectIssueInvalidJson: "invalid: .pj/project.json is not valid JSON",
	projectIssueUnsupportedVersion: "invalid: unsupported version {detail}",
	projectIssueUnknownKey: "invalid: unknown key \"{detail}\"",
	projectIssueInvalid: "invalid: invalid or missing \"{detail}\"",
	projectIssueDuplicateName: "invalid: name already used by {detail}",

	// Module projects: check (also part of workspaces check)
	projectsCheckRequest: "Projects check: {scope}",
	projectsCheckNone: "No project to check in {projectsDir}",
	projectsCheckHealthy: "{count} project(s) checked: healthy",
	projectsCheckWarnings: "{count} project(s) checked with {warnings} warning(s)",
	checkItemProjectInvalid: "{path}: {reason}",
	checkItemProjectOutside: "{path}: not a direct sub-directory of the projects directory ({projectsDir})",
	checkItemManifestMissing: "{path}: {file} is missing (it must declare the same name as WSC)",
	checkItemManifestInvalid: "{path}: {file} has no valid \"name\" (it must declare the same name as WSC)",
	checkItemManifestMismatch: "{path}: {file} declares \"{found}\", WSC declares \"{expected}\" (both must be identical)",
	checkItemLine: "  - {item}",
	checkItemRule: "{item} [{rule}]",

	// Toolchain (wsc lint, ...)
	toolchainRequest: "{capability}: {scope}",
	toolchainSkippedNotApplicable: "{path}: {capability} does not apply to {type} projects, skipped",
	toolchainSkippedOptional: "{path}: no \"{script}\" script ({capability} is optional for {type} projects), skipped",
	toolchainNothingToRun: "{capability}: nothing to run",
	toolchainRunning: "{capability}: {path}",
	toolchainDone: "{capability} passed: {count} project(s)",
	toolchainItemScriptMissing: "{path}: script \"{script}\" missing in {file} ({capability} is required for {type} projects: {by})",
	toolchainItemManifestUnreadable: "{path}: {file} cannot be read",
	checkItemPinMissing: ".: {file} does not pin the package manager (\"packageManager\": \"{packageManager}@<version>\"): the installed version is used",
	checkItemPinOtherManager: ".: {file} pins \"{pin}\", the workspace uses {packageManager}",
	checkItemToolConfigMissing: ".: {file} is missing ({tool}, needed by the {type} projects)",
	checkItemToolProjectConfigMissing: "{path}: {file} is missing ({tool}, needed by the {type} projects)",
	checkItemToolDevDependencyMissing: ".: {file} does not declare the dev dependency \"{name}\" ({tool}, needed by the {type} projects)",
	checkItemToolDependencyBuildMissing: ".: {file} has no build decision for \"{name}\" in {key} ({tool}, needed by the {type} projects)",
	checkItemToolManifestField: "{path}: {file} declares \"{field}\": {found}, {type} projects need \"{expected}\"",
	checkItemToolScriptModified: "{path}: script \"{script}\" is \"{found}\", WSC declares \"{expected}\"",
	toolchainSetupDryRun: "Workspace root: would add {items}",
	toolchainSetupInstall: "New dev dependencies declared at the workspace root ({names}): run \"{packageManager} install\" to install them",
	toolchainFailureExit: "exit code {code}",
	toolchainFailureSignal: "stopped by {signal}",

	// Rules (wsc rules)
	rulesListRequest: "Rules of workspace {workspace}",
	ruleChangeDryRun: "Dry run, nothing written: rule \"{id}\" would be {value} in {file}",
	ruleWorkspaceName: "The root package manifest declares the workspace name",
	ruleWorkspacePin: "The root package manifest pins the package manager (\"packageManager\")",
	ruleProjectName: "The package manifest of each project declares the project name",
	ruleToolConfig: "{tool} configuration at the workspace root, for the {type} projects: {files}",
	ruleToolProjectConfig: "{tool} configuration in each {type} project: {files}",
	ruleToolDevDependencies: "{tool} dev dependencies in the root {file}, for the {type} projects: {names}",
	ruleToolBuilds: "{tool} dependency build decisions in {file} ({key}), for the {type} projects: {names}",
	ruleScript: "Each {type} project declares the package script \"{script}\" in {file} ({by})",
	ruleScriptContent: "The package script \"{script}\" of each {type} project is \"{command}\"",
	ruleManifestField: "The {file} of each {type} project declares \"{field}\": \"{value}\""
} as const satisfies Record<string, string>;
