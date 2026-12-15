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
	referentialRead: "Referential: {root} (workspace \"{name}\", features: {features}, {count} project(s))",
	referentialProject: "Project {name}: {ecosystem} / {language}, features: {features}",
	referentialConcept: "  {concept}@{project}: {value} ({source})",
	referentialRules: "Rule overrides of {scope}: severities {severities}, additions {additions}",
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
