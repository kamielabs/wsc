import type {
	Ecosystem,
	Language,
	Nature,
	ProjectConceptId,
	ProjectFeature,
	ProjectPartId,
	RuleSeverity,
	WhenAbsent,
	WorkspaceFeature,
	WSCDeclarer
} from "@types";

/* -------------------------------------------------------------------------- */
/* The referential table (@data BaseReferential)                              */
/* -------------------------------------------------------------------------- */

/** What a line manages: a directory, a file, or a key of a JSON file. */
export type ReferentialLineType = "dir" | "file" | "prop";

/** Where a line applies (@data ReferentialScopes). */
export type ReferentialScopeId = "workspace" | "project";

/**
 * One scope (@data ReferentialScopes): its base directory, and its marker
 * (the name of a dir line of the scope: an instance is a base holding it).
 * - base target: the workspace the command runs on,
 * - base childrenOf: each direct sub-directory of the dir line `line`.
 */
export type ReferentialScopeSpec<LineName extends string = string> = {
	base: { kind: "target" } | { kind: "childrenOf"; line: LineName };
	marker: LineName;
};

/**
 * Closed lists a `memberOf` check names (resolved in one place: ReferentialChecks.memberOf).
 * ecosystemLanguages = the languages of the ecosystem read in the same file.
 */
export type ReferentialListId =
	| "workspaceFeatures"
	| "projectFeatures"
	| "ecosystems"
	| "ecosystemLanguages"
	| "projectConcepts"
	| "ruleSeverities";

/** Closed patterns a `pattern` check names (@data ReferentialPatterns). */
export type ReferentialPatternId = "workspaceName" | "projectName" | "conceptPath";

/**
 * What a check looks at in a prop value:
 * - value: the value itself (a text),
 * - items: each item of a list,
 * - keys / values: each key / each value of an object.
 */
export type ReferentialCheckOn = "value" | "items" | "keys" | "values";

/**
 * Closed set of checks. One kind = one method of the same name in
 * ReferentialChecks (@helpers), nowhere else. A new kind is code (one
 * place); a new line is data.
 *
 * - exists        dir/file: the right kind on disk (a file where a directory is wanted is a gap)
 * - json          file: a JSON object, every key declared by a prop line of this file
 * - equals        prop: exactly this value
 * - equalsDirName prop: the name of the directory holding the marker (workspace or project)
 * - pattern       prop: matches a declared pattern
 * - memberOf      prop: in a declared list
 * - unique        prop: a list without duplicates
 * - ruleKnown     prop: each key names a line of a known table, and that line is overridable
 */
export type ReferentialCheck =
	| { kind: "exists" }
	| { kind: "json" }
	| { kind: "equals"; value: string | number }
	| { kind: "equalsDirName" }
	| { kind: "pattern"; pattern: ReferentialPatternId; on: Exclude<ReferentialCheckOn, "keys"> }
	| { kind: "memberOf"; list: ReferentialListId; on: ReferentialCheckOn }
	| { kind: "unique" }
	| { kind: "ruleKnown" };

/**
 * One line of a referential table, without its name (the name is its key in the table).
 *
 * Examples (real, from the base table):
 * workspaceConfigFile: { scope: "workspace", type: "file", path: ".ws/wsc.json", managed: true, nature: "config",
 *   whenAbsent: "missing", check: [{ kind: "exists" }, { kind: "json" }], severity: "error", overridable: false }
 * workspaceConfigName: { scope: "workspace", type: "prop", file: "workspaceConfigFile", key: "name", managed: true,
 *   nature: "config", whenAbsent: "missing", check: [{ kind: "pattern", pattern: "workspaceName", on: "value" },
 *   { kind: "equalsDirName" }], severity: "error", overridable: false }
 *
 * - scope       where it applies (@data ReferentialScopes)
 * - path        dir/file: relative to the base of the scope, "/" separated, a dir ends with "/"
 * - file, key   prop: the name of its file line, and the JSON key
 * - managed     true: WSC writes it; false: WSC reads and checks it, the dev writes it
 * - nature      what it is (config = versioned, local = this machine only...)
 * - whenAbsent  missing: absence is a gap; empty: absence = empty content, never a gap
 * - check       what is checked when present, in order
 * - severity    severity of a gap
 * - overridable false: severity frozen, rules.json cannot name it
 */
export type ReferentialLineSpec = ReferentialLineWhere & {
	scope: ReferentialScopeId;
	managed: boolean;
	nature: Nature;
	whenAbsent: WhenAbsent;
	check: readonly ReferentialCheck[];
	severity: Exclude<RuleSeverity, "off">;
	overridable: boolean;
};

/** What a line is and where it is: on disk (dir, file) or a key of a file line (prop). */
export type ReferentialLineWhere =
	| { type: "dir"; path: string }
	| { type: "file"; path: string }
	| { type: "prop"; file: string; key: string };

/** A line with its name: the line id, and the rule id. */
export type ReferentialLine = ReferentialLineSpec & { name: string };

/** A line that names a path (dir or file, relative to the base of its scope): not a prop. */
export type ReferentialPathLine = Extract<ReferentialLine, { type: "dir" | "file" }>;

/** A prop line, with its file line and key. */
export type ReferentialPropLine = Extract<ReferentialLine, { type: "prop" }>;

/** The lines of one type (or of several types): what getFilteredLines returns for `type`. */
export type ReferentialLineOfType<Type extends ReferentialLineType> = Extract<ReferentialLine, { type: Type }>;

/**
 * Filters of ReferentialHelpers.getFilteredLines: one optional criterion per
 * filterable column of the table, plus withProps. Every criterion given must
 * match (intersection); an absent criterion keeps every line.
 *
 * - scope, managed, nature, whenAbsent, severity, overridable: the column equals the value,
 * - type: the column equals the value, or one of the values of a list,
 * - file: prop lines whose column `file` names this file line (only prop lines have it),
 * - withProps: true = the line holds prop lines (only a file line can: a "model file");
 *   false = it holds none (every dir and prop line, and a file line without prop lines).
 */
export type ReferentialLineFilters<Type extends ReferentialLineType = ReferentialLineType> = {
	scope?: ReferentialScopeId;
	type?: Type | readonly Type[];
	file?: string;
	managed?: boolean;
	nature?: Nature;
	whenAbsent?: WhenAbsent;
	severity?: ReferentialLineSpec["severity"];
	overridable?: boolean;
	withProps?: boolean;
};

/**
 * A component's table: the component guarantees every line of it.
 * "base" today; ts, lint... later, added by activation.
 */
export type ReferentialTable = {
	component: WSCDeclarer;
	lines: Readonly<Record<string, ReferentialLineSpec>>;
};

/**
 * Why a check failed (closed set, one text each). found/expected are shown as written.
 */
export type ReferentialProblem =
	| { kind: "absent" }
	| { kind: "wrongKind"; expected: "dir" | "file" }
	| { kind: "invalidJson" }
	| { kind: "notObject" }
	| { kind: "unknownKey"; key: string }
	| { kind: "wrongType"; found: string; expected: "text" | "list" | "object" }
	| { kind: "notEqual"; found: string; expected: string }
	| { kind: "notDirName"; found: string; expected: string }
	| { kind: "patternMismatch"; found: string; pattern: ReferentialPatternId }
	| { kind: "notMember"; found: string; list: ReferentialListId; allowed: string }
	| { kind: "duplicate"; found: string }
	| { kind: "ruleUnknown"; found: string }
	| { kind: "ruleNotOverridable"; found: string }
	/** The file passed every line of its table but does not fit its type: a WSC bug (a line is missing in the table). */
	| { kind: "tableIncomplete"; detail: string };

export type ReferentialCheckResult = { ok: true } | { ok: false; problem: ReferentialProblem };

/**
 * What a prop check may need besides the value:
 * - dirName: name of the directory holding the marker (workspace or project directory),
 * - file: the whole JSON object of the file (ecosystemLanguages reads its "ecosystem").
 */
export type ReferentialCheckContext = {
	dirName: string;
	file: Readonly<Record<string, unknown>>;
};

/** The model files the app uses typed (their file lines in the base table). */
export type ReferentialFileId = "workspaceConfigFile" | "workspaceRulesFile" | "projectConfigFile" | "projectRulesFile";

/** The rules files among them (@data ScopeModelFiles: rules of each scope). */
export type ReferentialRulesFileId = Extract<ReferentialFileId, "workspaceRulesFile" | "projectRulesFile">;

/**
 * A referential file as the read found it: provenance for `config show` and the traces.
 * found false only for a file whose absence counts as empty (whenAbsent "empty").
 */
export type WSCReferentialFile = {
	/** The file line of the table. */
	line: string;
	/** Absolute path. */
	file: string;
	found: boolean;
};

/**
 * The workspace itself. Entirely managed by WSC.
 *
 * `.ws/wsc.json`, complete format. Its rules are the lines workspaceConfig* of
 * @data BaseReferential (every key whenAbsent "missing": an absent key is a gap):
 *
 * ```json
 * {
 *     "version": 1,
 *     "name": "demo",
 *     "features": ["vcs"]
 * }
 * ```
 * - version: always 1 before the release,
 * - name: the name of the workspace directory (pattern workspaceName: lowercase letters,
 *   digits, ".", "_", "-", starting with a letter or a digit),
 * - features: opt-in workspace features (@data WorkspaceFeatures: "vcs"), each at most once; [] for none.
 */
export type WSCWorkspaceConfig = {
	version: 1;
	name: string;
	/** Opt-in workspace features. */
	features: WorkspaceFeature[];
};

/**
 * One project. Entirely managed by WSC.
 * Ecosystem and language are both explicit (no deduction).
 *
 * `.pj/project.json`, complete format. Its rules are the lines projectConfig* of
 * @data BaseReferential. Keys: "concepts" whenAbsent "empty" (absent = no override);
 * every other key whenAbsent "missing" (absent = a gap, no magic):
 *
 * ```json
 * {
 *     "version": 1,
 *     "name": "app",
 *     "ecosystem": "node-system",
 *     "language": "ts",
 *     "features": ["lint", "typecheck"],
 *     "concepts": { "project.distribution": "build" }
 * }
 * ```
 * - name: same pattern as a workspace name, and equal to the project directory name,
 * - ecosystem: @data Ecosystems ("node-system"); language: @data Languages ("js", "ts"), one of the ecosystem,
 * - features: opt-in project features (@data ProjectFeatures: "lint", "typecheck", "test", "bundle"), each at most once,
 * - concepts: value overrides of project concepts (@data ProjectConceptIds), over the default of the language.
 */
export type WSCProjectConfig = {
	version: 1;
	name: string;
	ecosystem: Ecosystem;
	language: Language;
	/** Opt-in project features. */
	features: ProjectFeature[];
	/** Value overrides of project concepts (over the language default). */
	concepts?: Partial<Record<ProjectConceptId, string>> | undefined;
};

/**
 * Rule overrides of the workspace or of a project.
 *
 * `.ws/rules.json` and `.pj/rules.json`, complete format (same shape). Its rules
 * are the lines *RulesFile, *RulesVersion, *RulesSeverities of @data BaseReferential.
 * The file is whenAbsent "empty": absent = no override, so ws init does not write it.
 * Keys: "version" whenAbsent "missing"; "severities" whenAbsent "empty" (absent = none):
 *
 * ```json
 * {
 *     "version": 1,
 *     "severities": {
 *         "lintScriptsKey": "warning"
 *     }
 * }
 * ```
 * - severities: by rule id = the NAME of a line of a referential table, "error" | "warning" | "off"
 *   (@data RuleSeverities). Only an overridable line can be named (check ruleKnown):
 *   no line of the WSC base is, so today any key is refused (the example names a
 *   future lint line).
 */
export type WSCRulesConfig = {
	version: 1;
	severities?: Record<string, RuleSeverity> | undefined;
};

/**
 * What each model file holds once read and checked (by its file line).
 */
export type ReferentialFileValues = {
	workspaceConfigFile: WSCWorkspaceConfig;
	workspaceRulesFile: WSCRulesConfig;
	projectConfigFile: WSCProjectConfig;
	projectRulesFile: WSCRulesConfig;
};

/**
 * Rule overrides of the workspace or of a project, as read.
 * found false: the rules file is absent, which counts as empty (no override).
 */
export type WSCRuleOverrides = {
	/** Absolute path of the rules file (.ws/rules.json or .pj/rules.json). */
	file: string;
	found: boolean;
	/** By rule id (line name). */
	severities: Record<string, RuleSeverity>;
};

/**
 * Resolved value of a project concept instance.
 * - "language": default of the part language,
 * - "project": override of .pj/project.json.
 */
export type WSCConceptValue = {
	value: string;
	source: "language" | "project";
};

/**
 * A part of a project: an ecosystem, a language of this ecosystem,
 * the directory of its native manifest, its concept instances.
 * v1: exactly one part, at the project root.
 */
export type WSCProjectPart = {
	id: ProjectPartId;
	/** Absolute directory of the part. */
	dir: string;
	ecosystem: Ecosystem;
	language: Language;
	concepts: Record<ProjectConceptId, WSCConceptValue>;
};

export type WSCReferentialProject = {
	name: string;
	/** Absolute project directory. */
	path: string;
	/** Absolute path of .pj/project.json. */
	file: string;
	config: WSCProjectConfig;
	rules: WSCRuleOverrides;
	parts: readonly [WSCProjectPart];
};

/**
 * The referential: everything WSC knows about a workspace, read once
 * from .ws/ and each .pj/. Frozen for the following phases.
 */
export type WSCReferential = {
	/** Absolute workspace root. */
	root: string;
	/** Every referential file the read went through, in read order (empty for a new workspace: nothing read). */
	files: WSCReferentialFile[];
	/**
	 * The content WSC writes for each managed file of the workspace scope, by
	 * file line name (workspaceConfigFile: the model of .ws/wsc.json). The
	 * wanted phase reads it; a file line without content here is never written.
	 */
	contents: Record<string, unknown>;
	workspace: {
		/** Absolute path of .ws/wsc.json. */
		file: string;
		config: WSCWorkspaceConfig;
		rules: WSCRuleOverrides;
	};
	/** Absolute projects directory (may not exist yet). */
	projectsDir: string;
	/** Projects, sorted by name. */
	projects: WSCReferentialProject[];
	/** Sub-directories of the projects directory without a project marker (absolute). */
	unmanaged: string[];
};

/**
 * Referential read failure: the first line of the table whose check failed.
 * Shown like a finding of the plan (path, problem, severity, rule), then the run stops.
 *
 * - rule: the line name,
 * - path: where, relative to the workspace root, with the key of a prop
 *   ("projects/app/.pj/project.json#name"),
 * - problem: why (one text per kind).
 */
export type ReferentialFailure = {
	ok: false;
	event: "referentialLineFailed";
	rule: string;
	path: string;
	problem: ReferentialProblem;
};

export type ReferentialReadResult =
	| { ok: true; referential: WSCReferential }
	| ReferentialFailure;

/**
 * A new referential (ws init): built in memory, nothing is written.
 */
export type ReferentialNewResult =
	| { ok: true; referential: WSCReferential }
	| { ok: false; event: "workspaceInitInvalidName"; value: string; problem: ReferentialProblem };
