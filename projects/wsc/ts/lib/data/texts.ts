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

	// Referential (.ws/ and .pj/ files)
	referentialRead: "Workspace \"{name}\" read from {file}: workspace features: {features}; {count} project(s) in {projectsDir}",
	referentialProject: "Project \"{name}\" read from {file}: ecosystem {ecosystem}, language {language}, project features: {features}",
	referentialConceptLanguage: "  {concept}@{project}: {value} (default of language {language})",
	referentialConceptProject: "  {concept}@{project}: {value} (overridden in {file})",
	referentialRules: "Rule overrides in {file}: {severities} severity override(s), {additions} addition(s)",
	referentialRulesNone: "Rule overrides: none ({file} absent)",
	referentialUnmanaged: "Not a project (no .pj/): {path}",
	referentialNone: "none",

	// Run phases (debug): what each phase produced
	runReferentialNew: "Phase referential: new workspace \"{name}\" in {root} (in memory, nothing written)",
	runActivation: "Activation: active {declarers}, {count} declared resource(s)",
	runState: "Phase state: {root} holds {count} entr(y/ies) ({entries})",
	runStateProbe: "  {path}: {found}",
	runStateMissing: "missing",
	runStateFound: "found ({kind})",
	runWanted: "Phase wanted: {count} resource(s)",
	runWantedResource: "  {path}: {kind}, nature {nature}, declared by {declarer}",
	runGate: "Phase gate: confirmed by {by}; lock: {lock}",
	runGateByYes: "--yes",
	runGateByUser: "the user",
	runLockMarker: "exclusive creation of {path} (first operation: a concurrent init fails on it)",

	// Plan and apply (info)
	planWorkspaceInit: "Plan for workspace \"{name}\" in {root}",
	planCreateDirectory: "  + {path}   create directory (WSC write, no native command)",
	planCreateFile: "  + {path}   create file (WSC write, no native command)",
	planUpdateFile: "  ~ {path}   update file (WSC write, no native command)",
	planNothing: "Nothing to do: the workspace already matches",
	confirmPlan: "Apply these {count} operation(s)? [y/N]",
	planDryRun: "Dry run, nothing written",
	applyDone: "  ✔ {path}",
	applyFailed: "  ✘ {path}: {detail}",
	applyNotAttempted: "  - {path} (not attempted)",
	workspaceInitDone: "Workspace \"{name}\" created in {root} ({done} done, 0 not done, 0 not attempted)",

	// Confirmation (C2): questions end with the accepted answers, "no" by default
	confirmedByYes: "Confirmed by --yes",
	confirmedByUser: "Confirmed by the user",
	confirmGlobalConfigSet: "Set {name} ({env}) to \"{value}\" in {file}? [y/N]",
	confirmGlobalConfigReset: "Reset every setting to its default value in {file}? [y/N]",

	// Module config
	configTargetGlobal: "Target: Global Config"
} as const satisfies Record<string, string>;
