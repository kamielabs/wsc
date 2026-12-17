import type {
	Ecosystem,
	Language,
	ProjectConceptId,
	ProjectFeature,
	ProjectPartId,
	RuleSeverity,
	WhenAbsent,
	WorkspaceFeature
} from "@types";

/**
 * The referential files (@data ReferentialFiles gives each one its place and absence rule).
 */
export type ReferentialFileId = "workspaceConfig" | "workspaceRules" | "projectConfig" | "projectRules";

/**
 * One line of @data ReferentialFiles.
 * - scope: workspace = in .ws/; project = in the .pj/ of each project,
 * - file: name inside that marker directory,
 * - whenAbsent: missing = the read fails; empty = absent counts as the empty content.
 */
export type ReferentialFileSpec = {
	scope: "workspace" | "project";
	file: string;
	whenAbsent: WhenAbsent;
};

/**
 * A referential file as the read found it: provenance for `config show` and the traces.
 * found false only for a file whose absence counts as empty (whenAbsent "empty").
 */
export type WSCReferentialFile = {
	id: ReferentialFileId;
	/** Absolute path. */
	file: string;
	found: boolean;
	whenAbsent: WhenAbsent;
};

/**
 * The workspace itself. Entirely managed by WSC.
 *
 * `.ws/wsc.json` (@data ReferentialFiles: whenAbsent "missing"), complete format
 * (every key required, whenAbsent "missing": an absent key makes the file invalid):
 *
 * ```json
 * {
 *     "version": 1,
 *     "name": "demo",
 *     "features": ["vcs"]
 * }
 * ```
 * - version: always 1 before the release,
 * - name: lowercase letters, digits, ".", "_", "-", starting with a letter or a digit,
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
 * `.pj/project.json` (@data ReferentialFiles: whenAbsent "missing"), complete format.
 * Keys: "concepts" whenAbsent "empty" (absent = no override); every other key
 * whenAbsent "missing" (absent = invalid file, no magic):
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
 * `.ws/rules.json` and `.pj/rules.json`, complete format (same shape).
 * The file is whenAbsent "empty" (@data ReferentialFiles): absent = no override,
 * so ws init does not write it. Keys: "version" whenAbsent "missing";
 * "severities" and "additions" whenAbsent "empty" (absent = none):
 *
 * ```json
 * {
 *     "version": 1,
 *     "severities": {
 *         ".ws/wsc.json": "off"
 *     },
 *     "additions": {
 *         ".gitignore": ["*.bak"]
 *     }
 * }
 * ```
 * - severities: by rule id, "error" | "warning" | "off" (@data RuleSeverities),
 * - additions: by rule id, entries the dev adds to what WSC guarantees (read, not used yet),
 * - rule id: "<resource>" or "<resource>#<field or key>" (@data RuleIdPattern); the
 *   resource path of a base resource (".ws/wsc.json") is its rule id.
 */
export type WSCRulesConfig = {
	version: 1;
	severities?: Record<string, RuleSeverity> | undefined;
	additions?: Record<string, string[]> | undefined;
};

/**
 * What each referential file holds once read and validated (by file id).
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
	severities: Record<string, RuleSeverity>;
	additions: Record<string, string[]>;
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
 * Core event keys a referential read can fail with.
 */
export type ReferentialErrorEvent =
	| "referentialFileMissing"
	| "referentialFileInvalidJson"
	| "referentialFileUnsupportedVersion"
	| "referentialFileUnknownKey"
	| "referentialFileInvalid"
	| "referentialProjectsNotDirectory"
	| "referentialProjectNameMismatch"
	| "referentialProjectLanguageMismatch";

/**
 * Referential read failure.
 *
 * - file: the offending file or directory,
 * - detail: the offending key, value or name,
 * - expected: what was expected instead, when it applies ("" otherwise).
 */
export type ReferentialFailure = {
	ok: false;
	event: ReferentialErrorEvent;
	file: string;
	detail: string;
	expected: string;
};

export type ReferentialReadResult =
	| { ok: true; referential: WSCReferential }
	| ReferentialFailure;

/**
 * A new referential (ws init): built in memory, nothing is written.
 */
export type ReferentialNewResult =
	| { ok: true; referential: WSCReferential }
	| { ok: false; event: "workspaceInitInvalidName"; value: string };
