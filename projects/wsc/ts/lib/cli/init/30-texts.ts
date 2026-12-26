import { CoreTextsShape } from "@kamie-oss/core";

/**
 * WSC standalone texts (English source), given to CLI.init().
 *
 * Declared in CLI.init({ texts }) and resolved with tools.i18n.text():
 * translations are loaded from the stage localesDir (e.g. fr.json).
 */
export const WSC_TEXTS = {
	// Globals: working directory and target resolution
	// debug = one line per decision WSC takes and why; trace = every read, probe and intermediate value.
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
	referentialRules: "Rule overrides in {file}: {severities} severity override(s)",
	referentialFileRead: "Referential file {file}: read, every entry of {entry} passed",
	referentialFileAbsentEmpty: "Referential file {file}: absent, counts as empty (whenAbsent empty: no override)",
	referentialUnmanaged: "Not a project (no {marker}/): {path}",
	referentialNone: "none",
	// Why an entry of the referential failed (one text per problem kind, @types ReferentialProblem)
	problemAbsent: "missing (whenAbsent missing)",
	problemWrongKind: "another kind on disk (a {expected} is wanted)",
	problemInvalidJson: "not valid JSON",
	problemNotObject: "not a JSON object",
	problemUnknownKey: "unknown key \"{key}\" (no entry of the referential declares it)",
	problemWrongType: "{found} has the wrong type ({expected} expected)",
	problemNotEqual: "{found} instead of {expected}",
	problemNotDirName: "\"{found}\" differs from the directory name \"{expected}\"",
	problemPatternMismatch: "\"{found}\" does not match the pattern {pattern}",
	problemNotMember: "\"{found}\" is not one of the list {list} ({allowed})",
	problemDuplicate: "{found} listed more than once",
	problemRuleUnknown: "\"{found}\" names no entry of the referential",
	problemRuleCheckUnknown: "\"{found}\" is not a check of \"{rule}\" (its checks: {allowed})",
	problemRuleNotOverridable: "the severity of the check \"{found}\" of \"{rule}\" cannot be overridden",
	problemTableIncomplete: "the file passed its entries but does not fit its type at {detail} (WSC bug: an entry is missing in the table)",
	// Why a referential table cannot be read: a mistake in WSC (one text per problem kind, @types ReferentialTableProblem)
	tableNameInvalid: "not a valid name (expected: name, name.Dir or name#key)",
	tableNameDuplicate: "declared more than once",
	tablePathMissing: "a directory or a file needs a path",
	tableFileUnknown: "no table declares its file \"{file}\"",
	tableCheckDuplicate: "the check {check} is declared more than once",
	tableCheckMisplaced: "the check {check} does not apply to a {type}",

	// Run phases: decisions in debug, what each phase produced in trace
	runReferentialNew: "Phase referential: new workspace \"{name}\" in {root} (in memory, nothing written)",
	runActivation: "Phase activation: active table(s) {declarers}, {count} directories and files for the next phases",
	runReferentialCurrent: "Phase referential: workspace \"{name}\" from {file} (read once for the target, used as is)",
	runState: "Phase state: {root} holds {count} entr(y/ies) ({entries})",
	runStateNoEntry: "Phase state: {root} holds 0 entr(y/ies) (none)",
	runStateProbeFound: "  {path}: found ({kind})",
	runStateProbeMissing: "  {path}: not found on disk",
	runWanted: "Phase wanted: {count} resource(s)",
	runWantedResource: "  {path}: entry {rule}, {kind}, nature {nature}, when absent: {whenAbsent}, checks: {checks}, declared by {declarer}",
	runPlan: "Phase plan: {findings} finding(s), {operations} operation(s), {absentEmpty} absent counted as empty, {ignored} ignored",
	runPlanAbsentEmpty: "  {path}: absent, counts as empty (whenAbsent empty): no finding, nothing created",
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
	// Check (info)
	checkHeader: "Check of workspace \"{name}\" in {root}: {count} directories and files of the referential",
	checkResourceOk: "  ✔ {path}   {rule}: {kind}, nature {nature}, as WSC wants it",
	checkResourceDevOk: "  ✔ {path}   {rule}: {kind}, nature {nature}, present, content written by the dev (its entries passed at the referential read)",
	checkResourceAbsentEmpty: "  ∅ {path}   {rule}: {kind}, nature {nature}, absent, counts as empty (nothing to check)",
	checkResourceFinding: "  {icon} {path}   {rule}: {kind}, nature {nature}, {gap} → {severity}, check {check} ({source})",
	checkIconError: "✘",
	checkIconWarning: "⚠",
	checkIconOff: "·",
	checkGapMissing: "missing",
	checkGapWrongKind: "another kind on disk (file instead of directory, or the other way round)",
	checkGapContentDiffers: "content differs from what WSC wants (JSON compared value by value, formatting ignored)",
	checkSourceReferential: "severity of the referential",
	checkSourceRules: "set in {file}",
	checkIgnored: "Ignored, declared by nobody (WSC only checks what it declares): {path}",
	checkDone: "Workspace \"{name}\" checked: {errors} error(s), {warnings} warning(s), {off} off",
	workspaceInitDone: "Workspace \"{name}\" created in {root} ({done} done, 0 not done, 0 not attempted)",

	// Confirmation (C2): questions end with the accepted answers, "no" by default
	confirmedByYes: "Confirmed by --yes",
	confirmedByUser: "Confirmed by the user",
	confirmGlobalConfigSet: "Set {name} ({env}) to \"{value}\" in {file}? [y/N]",
	confirmGlobalConfigReset: "Reset every setting to its default value in {file}? [y/N]",

	// Module config
	configTargetGlobal: "config show: global configuration (target [global])",
	configTargetWorkspace: "config show: referential of workspace \"{name}\" (target [workspace])",
	configTargetProject: "config show: referential of project \"{name}\" (target [project])",
	configColumnKey: "Key",
	configColumnValue: "Value",
	configColumnSource: "Source",
	configValueNone: "none",
	configSourceFile: "{file}",
	configSourceFileAbsent: "{file} (absent, counts as empty)",
	configSourceLanguage: "default of language {language}",
	configSourceProjects: "{dir}/ (sub-directories holding {marker}/)",
	configSourceUnmanaged: "{dir}/ (sub-directories without {marker}/: not projects)"
} as const satisfies CoreTextsShape;
