import type { BaseReferential } from "@data";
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
/* The referential tables (@data Referentials)                                */
/* -------------------------------------------------------------------------- */

/**
 * The name of an entry says what the entry is. It is also its id (the rule id
 * shown in the findings, the name rules.json uses):
 *
 * - `workspaceConfig.Dir`      a directory (letters and digits, then ".Dir"),
 * - `workspaceConfig`          a file (letters and digits only),
 * - `workspaceConfig#version`  a key of that file; one "#" per level
 *                              (`packageJson#scripts#lint` = "lint" inside "scripts").
 *
 * The name is read in one place, ReferentialHelpers.readEntries: every other
 * brick gets a ReferentialEntry, with its explicit type.
 */
export type ReferentialDirName = `${string}.Dir`;
export type ReferentialKeyName = `${string}#${string}`;

/** What an entry manages: a directory, a file, or a key of a file. */
export type ReferentialEntryType = "dir" | "file" | "key";

/** Where an entry applies (@data ReferentialScopes). */
export type ReferentialScopeId = "workspace" | "project";

/**
 * One scope (@data ReferentialScopes): its base directory, and its marker
 * (the name of a dir entry of the scope: a scope directory is a base holding it).
 * - base target: the workspace the command runs on,
 * - base childrenOf: each direct sub-directory of the dir entry `dir`.
 */
export type ReferentialScopeSpecs<DirName extends ReferentialDirName = ReferentialDirName> = {
	base: { kind: "target" } | { kind: "childrenOf"; dir: DirName };
	marker: DirName;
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
 * What a check looks at in the value of a key:
 * - value: the value itself (a text),
 * - items: each item of a list,
 * - keys / values: each key / each value of an object,
 * - subValues: each value of each object of an object (the severities of rules.json).
 */
export type ReferentialCheckOn = "value" | "items" | "keys" | "values" | "subValues";

/**
 * Closed set of checks. A new kind is code (one place: ReferentialChecks,
 * @helpers); a new entry is data. The types of entry each kind applies to are
 * in @data ReferentialCheckTypes.
 *
 * - exists        dir/file: something is there (see whenAbsent), and it is of the right kind
 *                 (a file where a directory is wanted is a gap); key: the key is there
 * - json          file: readable JSON, holding an object
 * - knownKeys     file: every key of the file (first level) is declared by a key entry
 * - sameContent   file: the content is the one WSC writes (JSON compared by meaning)
 * - equals        key: exactly this value
 * - equalsDirName key: the name of the directory holding the marker (workspace or project)
 * - pattern       key: matches a declared pattern
 * - memberOf      key: in a declared list
 * - unique        key: a list without duplicates
 * - ruleKnown     key: each rule named is an entry, each check named is one of its checks, overridable
 */
export type ReferentialCheck =
	| { kind: "exists" }
	| { kind: "json" }
	| { kind: "knownKeys" }
	| { kind: "sameContent" }
	| { kind: "equals"; value: string | number }
	| { kind: "equalsDirName" }
	| { kind: "pattern"; pattern: ReferentialPatternId; on: Exclude<ReferentialCheckOn, "keys" | "subValues"> }
	| { kind: "memberOf"; list: ReferentialListId; on: ReferentialCheckOn }
	| { kind: "unique" }
	| { kind: "ruleKnown" };

export type ReferentialCheckKind = ReferentialCheck["kind"];

/**
 * What the dev may say about a check:
 * - severity    severity of the gap this check finds
 * - overridable false: severity frozen, rules.json cannot name this check
 */
export type ReferentialCheckSeverity = {
	severity: Exclude<RuleSeverity, "off">;
	overridable: boolean;
};

/** A check of an entry: each check carries its own severity (one may be required, another not). */
export type ReferentialEntryCheck = ReferentialCheck & ReferentialCheckSeverity;

/** The first check of every entry: it carries the severity of an absence and of a wrong kind. */
export type ReferentialExistsCheck = Extract<ReferentialCheck, { kind: "exists" }> & ReferentialCheckSeverity;

/**
 * An entry as written in a table: its name is its key in the table.
 *
 * - scope       where it applies (@data ReferentialScopes)
 * - managed     true: WSC writes it; false: WSC reads and checks it, the dev writes it
 * - nature      what it is (config = versioned, local = this machine only...)
 * - whenAbsent  missing: absence is a gap (severity of the check exists); empty: absence = empty content, never a gap
 * - check       what is checked, in order: `exists` first, then each kind at most once
 */
export type ReferentialSpecs = {
	scope: ReferentialScopeId;
	managed: boolean;
	nature: Nature;
	whenAbsent: WhenAbsent;
	check: readonly [ReferentialExistsCheck, ...ReferentialEntryCheck[]];
};

/** path: relative to the base of the scope, "/" separated, a directory ends with "/". */
export type ReferentialDirSpecs = ReferentialSpecs & { path: `${string}/` };
export type ReferentialFileSpecs = ReferentialSpecs & { path: string };
/** No path: the name says which file (`workspaceConfig#version`: the file workspaceConfig). */
export type ReferentialKeySpecs = ReferentialSpecs & { path?: never };

/** One table: every entry a declarer declares, by name. */
export type ReferentialTable = Readonly<{
	[dir: ReferentialDirName]: ReferentialDirSpecs;
	[key: ReferentialKeyName]: ReferentialKeySpecs;
	[name: string]: ReferentialDirSpecs | ReferentialFileSpecs | ReferentialKeySpecs;
}>;

/** The tables, by declarer: "base" today; ts, lint... later. */
export type ReferentialTables = Readonly<Record<string, ReferentialTable>>;

/**
 * An entry once its table is read (ReferentialHelpers.readEntries): its
 * declarer, its name, and its type, explicit. Nothing is deduced from the name after that.
 * - path  dir/file: relative to the base of its scope
 * - file  key: the name of its file entry
 * - keys  key: where it is in the file, one item per level (["scripts", "lint"])
 */
export type ReferentialEntry = ReferentialSpecs & { declarer: WSCDeclarer; name: string } & (
	| { type: "dir"; path: string }
	| { type: "file"; path: string }
	| { type: "key"; file: string; keys: readonly string[] }
);

/** The entries of one type (or of several types): what getFilteredEntries returns for `type`. */
export type ReferentialEntryOfType<Type extends ReferentialEntryType> = Extract<ReferentialEntry, { type: Type }>;

/** An entry that has a path on disk: a directory or a file, not a key. */
export type ReferentialPathEntry = ReferentialEntryOfType<"dir" | "file">;

/**
 * Filters of ReferentialHelpers.getFilteredEntries: one optional criterion per
 * field of an entry, plus withKeys. Every criterion given must match
 * (intersection); an absent criterion keeps every entry.
 *
 * - declarer, scope, managed, nature, whenAbsent: the field equals the value,
 * - type: the field equals the value, or one of the values of a list,
 * - file: the key entries of this file entry,
 * - withKeys: true = the entry has key entries (only a file entry can: a "model file");
 *   false = it has none (every dir and key entry, and a file entry without key entries).
 */
export type ReferentialEntryFilters<Type extends ReferentialEntryType = ReferentialEntryType> = {
	declarer?: WSCDeclarer;
	scope?: ReferentialScopeId;
	type?: Type | readonly Type[];
	file?: string;
	managed?: boolean;
	nature?: Nature;
	whenAbsent?: WhenAbsent;
	withKeys?: boolean;
};

/**
 * Why a table cannot be read: a mistake in WSC itself, never in a workspace.
 * What TypeScript cannot see in the tables is refused here:
 * - nameInvalid: none of the three forms (`workspaceConfig.dir`, `workspaceConfig#`),
 * - nameDuplicate: declared by two tables,
 * - pathMissing: a file without path,
 * - fileUnknown: a key whose file no table declares,
 * - checkDuplicate: the same kind twice in an entry (rules.json could not tell them apart),
 * - checkMisplaced: a kind that does not apply to this type of entry.
 */
export type ReferentialTableProblem =
	| { kind: "nameInvalid" }
	| { kind: "nameDuplicate" }
	| { kind: "pathMissing" }
	| { kind: "fileUnknown"; file: string }
	| { kind: "checkDuplicate"; check: ReferentialCheckKind }
	| { kind: "checkMisplaced"; check: ReferentialCheckKind; type: ReferentialEntryType };

export type ReferentialTableFailure = {
	ok: false;
	event: "referentialTableInvalid";
	/** The name of the entry. */
	entry: string;
	problem: ReferentialTableProblem;
};

export type ReferentialEntriesResult =
	| { ok: true; entries: ReferentialEntry[] }
	| ReferentialTableFailure;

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
	| { kind: "ruleCheckUnknown"; found: string; rule: string; allowed: string }
	| { kind: "ruleNotOverridable"; found: string; rule: string }
	/** The file passed every check of its entries but does not fit its type: a WSC bug (an entry is missing in the table). */
	| { kind: "tableIncomplete"; detail: string };

export type ReferentialCheckResult = { ok: true } | { ok: false; problem: ReferentialProblem };

/**
 * What the check of a key may need besides the value:
 * - dirName: name of the directory holding the marker (workspace or project directory),
 * - file: the whole JSON object of the file (ecosystemLanguages reads its "ecosystem"),
 * - entries: every known entry (ruleKnown looks the rule names up).
 */
export type ReferentialCheckContext = {
	dirName: string;
	file: Readonly<Record<string, unknown>>;
	entries: readonly ReferentialEntry[];
};

/** The files of the base table (its names without ".Dir" nor "#"): the model files, read typed. */
export type ReferentialFileId = Exclude<keyof typeof BaseReferential.base, ReferentialDirName | ReferentialKeyName>;

/** The rules files among them (@data ScopeModelFiles: rules of each scope). */
export type ReferentialRulesFileId = Extract<ReferentialFileId, "workspaceRules" | "projectRules">;

/**
 * A referential file as the read found it: provenance for `config show` and the traces.
 * found false only for a file whose absence counts as empty (whenAbsent "empty").
 */
export type WSCReferentialFile = {
	/** The name of its file entry. */
	entry: string;
	/** Absolute path. */
	file: string;
	found: boolean;
};

/**
 * The workspace itself. Entirely managed by WSC.
 *
 * `.ws/wsc.json`, complete format. Its rules are the entries workspaceConfig#* of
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
 * `.pj/project.json`, complete format. Its rules are the entries projectConfig#* of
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
 * are the entries workspaceRules* and projectRules* of @data BaseReferential.
 * The file is whenAbsent "empty": absent = no override, so ws init does not write it.
 * Keys: "version" whenAbsent "missing"; "severities" whenAbsent "empty" (absent = none):
 *
 * ```json
 * {
 *     "version": 1,
 *     "severities": {
 *         "packageJson#scripts#lint": { "equals": "warning" }
 *     }
 * }
 * ```
 * - severities: by rule id (the NAME of an entry of a referential table), then by check
 *   (one of the kinds the entry declares): "error" | "warning" | "off" (@data RuleSeverities).
 *   Only an overridable check can be named (check ruleKnown): no check of the WSC base is,
 *   so today any key is refused (the example names a future lint entry).
 */
export type WSCRulesConfig = {
	version: 1;
	severities?: Record<string, Record<string, RuleSeverity>> | undefined;
};

/**
 * What each model file holds once read and checked (by its file entry).
 */
export type ReferentialFileValues = {
	workspaceConfig: WSCWorkspaceConfig;
	workspaceRules: WSCRulesConfig;
	projectConfig: WSCProjectConfig;
	projectRules: WSCRulesConfig;
};

/**
 * Rule overrides of the workspace or of a project, as read.
 * found false: the rules file is absent, which counts as empty (no override).
 */
export type WSCRuleOverrides = {
	/** Absolute path of the rules file (.ws/rules.json or .pj/rules.json). */
	file: string;
	found: boolean;
	/** By rule id (entry name), then by check kind. */
	severities: Record<string, Record<string, RuleSeverity>>;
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
	/** Every entry of every known table, read and verified once: the next phases select among them. */
	entries: readonly ReferentialEntry[];
	/** Every referential file the read went through, in read order (empty for a new workspace: nothing read). */
	files: WSCReferentialFile[];
	/**
	 * The content WSC writes for each managed file of the workspace scope, by
	 * file entry name (workspaceConfig: the model of .ws/wsc.json). The
	 * wanted phase reads it; a file entry without content here is never written.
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
 * Referential read failure: the first entry of the table whose check failed.
 * Shown like a finding of the plan (path, problem, severity, rule), then the run stops.
 *
 * - rule: the entry name,
 * - path: where, relative to the workspace root, with the key inside a file
 *   ("projects/app/.pj/project.json#name"),
 * - problem: why (one text per kind).
 */
export type ReferentialFailure = {
	ok: false;
	event: "referentialEntryFailed";
	rule: string;
	path: string;
	problem: ReferentialProblem;
};

export type ReferentialReadResult =
	| { ok: true; referential: WSCReferential }
	| ReferentialFailure
	| ReferentialTableFailure;

/**
 * A new referential (ws init): built in memory, nothing is written.
 */
export type ReferentialNewResult =
	| { ok: true; referential: WSCReferential }
	| { ok: false; event: "workspaceInitInvalidName"; value: string; problem: ReferentialProblem }
	| ReferentialTableFailure;
