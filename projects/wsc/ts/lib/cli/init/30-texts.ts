import { CoreTextsShape } from "@kamie-oss/core";

/**
 * WSC standalone texts (English source), given to CLI.init().
 *
 * Declared in CLI.init({ texts }) and resolved with tools.i18n.text():
 * translations are loaded from the stage localesDir (e.g. fr.json).
 */
export const WSC_TEXTS = {
	// Globals: working directory and target resolution
	// debug = every step WSC goes through, in order: one opening line per step ("Startup …", "Phase …"),
	// then its outcome, indented. trace = the detail inside each step: the methods and their objects
	// (DiagnosticsService), no text but the "trace…" ones below.
	startupConfig: "Startup: global configuration, read and checked",
	startupConfigValid: "  valid: {file}",
	startupConfigInvalid: "  invalid: {file} (only config reset, help and version can run)",
	startupWorkingDirectory: "Startup: working directory, where WSC runs",
	workingDirectoryProcess: "  {path} (process cwd)",
	workingDirectorySandbox: "  {path} (sandbox)",
	startupTarget: "Startup: target, what the command works on (asked: {target})",
	startupTargetProject: "Startup: target, what the command works on (asked: project {project})",
	targetResolvedGlobal: "  resolved: [global]",
	targetResolvedWorkspace: "  resolved: [workspace] {workspace}",
	targetResolvedProject: "  resolved: [project] {project} (workspace: {workspace})",

	// Referential (.ws/ and .pj/ files)
	startupReferential: "Startup: referential, the files of {workspace} read and checked",
	startupReferentialInvalid: "  invalid (only help and version can run)",
	referentialRead: "  workspace \"{name}\" read from {file}: workspace features: {features}; {count} project(s) in {projectsDir}",
	referentialProject: "  project \"{name}\" read from {file}: ecosystem {ecosystem}, language {language}, project features: {features}",
	referentialUnmanaged: "  not a project (no {marker}/): {path}",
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

	// Run phases (debug): the opening line of each phase (RunManager._enter, @data RunPhaseTexts)…
	phaseReferential: "Phase {position}/{total} referential: the model of the workspace",
	phaseActivation: "Phase {position}/{total} activation: the tables that apply, and the paths they declare",
	phaseState: "Phase {position}/{total} state: what the disk holds at these paths",
	phaseWanted: "Phase {position}/{total} wanted: what the disk should hold at these paths",
	phasePlan: "Phase {position}/{total} plan: the gaps between wanted and state, and the operations that close them",
	phaseGate: "Phase {position}/{total} gate: the green light before anything is written",
	phaseApply: "Phase {position}/{total} apply: the operations, one by one",
	// …then its outcome
	runReferentialNew: "  new workspace \"{name}\" in {root} (in memory, nothing written)",
	runReferentialCurrent: "  workspace \"{name}\" from {file} (read at startup, used as is)",
	runActivation: "  active table(s) {declarers}: {count} directories and files",
	runState: "  {found} found, {absent} absent",
	runWanted: "  {count} directories and files wanted, {projects} project(s) known",
	runPlan: "  {findings} gap(s), {operations} operation(s), {absentEmpty} absent that count as empty",
	runGateDryRun: "  dry run: stops here, nothing is written",
	runGateByYes: "  confirmed by --yes; lock: exclusive creation of {path} (first operation: a concurrent init fails on it)",
	runGateByUser: "  confirmed by the user; lock: exclusive creation of {path} (first operation: a concurrent init fails on it)",
	runGateCannotAsk: "  a confirmation is needed and nobody can be asked (quiet console or no interactive terminal)",
	runGateDeclined: "  declined by the user",
	runApply: "  {done} done, {failed} failed, {notAttempted} not attempted",

	// Specific actions of a method (trace): only what the traced objects do not say
	traceFileAbsentEmpty: "{file} is absent: counts as empty",
	traceKeyAbsentEmpty: "{entry} is absent: counts as empty",
	traceCheck: "check {check} of {entry}",
	traceCompareContent: "compare the content of {path} by meaning (JSON)",
	traceNoGap: "{path}: no gap",
	traceAskUser: "ask the user",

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
