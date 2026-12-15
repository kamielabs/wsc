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

	// Confirmation (C2): questions end with the accepted answers, "no" by default
	confirmedByYes: "Confirmed by --yes",
	confirmedByUser: "Confirmed by the user",
	confirmGlobalConfigSet: "Set {name} ({env}) to \"{value}\" in {file}? [y/N]",
	confirmGlobalConfigReset: "Reset every setting to its default value in {file}? [y/N]",

	// Module config
	configTargetGlobal: "Target: Global Config"
} as const satisfies Record<string, string>;
