import type {
	Ecosystem,
	Language,
	ProjectConceptId,
	ProjectFeature,
	ProjectPartId,
	RuleSeverity,
	WorkspaceFeature
} from "@types";

/**
 * `.ws/wsc.json`: the workspace itself. Entirely managed by WSC.
 */
export type WSCWorkspaceConfig = {
	version: 1;
	name: string;
	/** Opt-in workspace features. */
	features: WorkspaceFeature[];
};

/**
 * `.pj/project.json`: one project. Entirely managed by WSC.
 * Ecosystem and language are both explicit (no deduction).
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
 * `.ws/rules.json` and `.pj/rules.json`: rule overrides, optional file.
 *
 * - severities: severity override, by rule id.
 * - additions: entries the dev adds to what WSC guarantees, by rule id.
 */
export type WSCRulesConfig = {
	version: 1;
	severities?: Record<string, RuleSeverity> | undefined;
	additions?: Record<string, string[]> | undefined;
};

/**
 * Rule overrides of the workspace or of a project.
 * The rules file is optional: when absent (found: false), there is no override.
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
