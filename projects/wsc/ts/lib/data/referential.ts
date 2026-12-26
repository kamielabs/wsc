import type {
	ReferentialCheckKind,
	ReferentialDirName,
	ReferentialEntryType,
	ReferentialFileId,
	ReferentialPatternId,
	ReferentialRulesFileId,
	ReferentialScopeId,
	ReferentialScopeSpecs,
	ReferentialTables
} from "@types";

/**
 * Format versions of the referential files. Another version is reported as
 * unsupported (check "equals" of the #version entries below).
 * They stay 1 until a release: only used for migration plans afterwards.
 */
export const WSC_WORKSPACE_CONFIG_VERSION = 1;
export const WSC_PROJECT_CONFIG_VERSION = 1;
export const WSC_RULES_CONFIG_VERSION = 1;

/**
 * Patterns a `pattern` check names (by id, field "check" of an entry).
 *
 * - workspaceName, projectName: usable as a package name: lowercase letters,
 *   digits, ".", "_", "-", starting with a letter or a digit,
 * - conceptPath: a directory relative to the project part, "/" separated,
 *   no "." nor ".." segment.
 */
export const ReferentialPatterns = {
	workspaceName: /^[a-z0-9][a-z0-9._-]*$/,
	projectName: /^[a-z0-9][a-z0-9._-]*$/,
	conceptPath: /^(?!\.{1,2}(\/|$))[A-Za-z0-9_-][A-Za-z0-9._-]*(\/(?!\.{1,2}(\/|$))[A-Za-z0-9_-][A-Za-z0-9._-]*)*$/
} as const satisfies Record<ReferentialPatternId, RegExp>;

/**
 * The types of entry each kind of check applies to (@types ReferentialCheck).
 * A check declared on another type is refused when the tables are read.
 *
 * | kind                                                              | applies to     |
 * | ----------------------------------------------------------------- | -------------- |
 * | exists                                                            | dir, file, key |
 * | json, knownKeys, sameContent                                      | file           |
 * | equals, equalsDirName, pattern, memberOf, unique, ruleKnown       | key            |
 */
export const ReferentialCheckTypes = {
	exists: ["dir", "file", "key"],
	json: ["file"],
	knownKeys: ["file"],
	sameContent: ["file"],
	equals: ["key"],
	equalsDirName: ["key"],
	pattern: ["key"],
	memberOf: ["key"],
	unique: ["key"],
	ruleKnown: ["key"]
} as const satisfies Record<ReferentialCheckKind, readonly ReferentialEntryType[]>;

/**
 * THE REFERENTIAL OF THE WSC BASE: what every workspace has, guaranteed by WSC.
 * One entry per thing WSC manages. Nothing about .ws/, .pj/ or projects/ is
 * written anywhere else: the code reads it from here (ReferentialHelpers.markers)
 * and from the scopes below (ReferentialScopes).
 *
 * The name of an entry says what it is, and is its id (the rule id shown in
 * the findings, the name rules.json uses):
 * - `workspaceConfig.Dir`      a directory,
 * - `workspaceConfig`          a file,
 * - `workspaceConfig#version`  a key of that file (one "#" per level: `file#key#subKey`).
 *
 * Fields (@types ReferentialSpecs):
 * - scope       workspace | project (@data ReferentialScopes: where the entry applies, its base directory)
 * - path        directory and file only: relative to the base of the scope; a directory ends with "/"
 * - managed     true: WSC writes it; false: the dev writes it, WSC reads and checks it
 * - nature      what it is (config = versioned, local = this machine only)
 * - whenAbsent  missing: absence is a gap; empty: absence = empty content, never a gap
 * - check       checked in order (@types ReferentialCheck), `exists` first; each check carries:
 *   - severity    severity of the gap it finds (exists: absence and wrong kind)
 *   - overridable whether rules.json may change it: false everywhere, the base of WSC is never overridden (kame 17/12)
 *
 * When each entry is checked:
 * - the files holding keys (the model files) and their keys: phase
 *   referential, on each directory of their scope; the first failing entry stops
 *   the run whatever its severity (the model is unusable: the activation phase reads it),
 * - the directories and files of the workspace scope: phase plan, against the disk (findings).
 *
 * | name                      | scope     | path             | managed | nature | whenAbsent | check                                                 |
 * | ------------------------- | --------- | ---------------- | ------- | ------ | ---------- | ----------------------------------------------------- |
 * | workspaceConfig.Dir       | workspace | .ws/             | yes     | config | missing    | exists                                                |
 * | workspaceConfig           | workspace | .ws/wsc.json     | yes     | config | missing    | exists, json, knownKeys, sameContent                  |
 * | workspaceConfig#version   | workspace |                  | yes     | config | missing    | exists, equals 1                                      |
 * | workspaceConfig#name      | workspace |                  | yes     | config | missing    | exists, pattern workspaceName, equalsDirName          |
 * | workspaceConfig#features  | workspace |                  | yes     | config | missing    | exists, memberOf workspaceFeatures, unique            |
 * | workspaceRules            | workspace | .ws/rules.json   | no      | config | empty      | exists, json, knownKeys                               |
 * | workspaceRules#version    | workspace |                  | no      | config | missing    | exists, equals 1                                      |
 * | workspaceRules#severities | workspace |                  | no      | config | empty      | exists, ruleKnown, memberOf ruleSeverities            |
 * | workspaceState.Dir        | workspace | .ws/.state/      | yes     | local  | empty      | exists                                                |
 * | projects.Dir              | workspace | projects/        | yes     | config | empty      | exists                                                |
 * | projectConfig.Dir         | project   | .pj/             | yes     | config | missing    | exists                                                |
 * | projectConfig             | project   | .pj/project.json | yes     | config | missing    | exists, json, knownKeys, sameContent                  |
 * | projectConfig#version     | project   |                  | yes     | config | missing    | exists, equals 1                                      |
 * | projectConfig#name        | project   |                  | yes     | config | missing    | exists, pattern projectName, equalsDirName            |
 * | projectConfig#ecosystem   | project   |                  | yes     | config | missing    | exists, memberOf ecosystems                           |
 * | projectConfig#language    | project   |                  | yes     | config | missing    | exists, memberOf ecosystemLanguages                   |
 * | projectConfig#features    | project   |                  | yes     | config | missing    | exists, memberOf projectFeatures, unique              |
 * | projectConfig#concepts    | project   |                  | yes     | config | empty      | exists, memberOf projectConcepts, pattern conceptPath |
 * | projectRules              | project   | .pj/rules.json   | no      | config | empty      | exists, json, knownKeys                               |
 * | projectRules#version      | project   |                  | no      | config | missing    | exists, equals 1                                      |
 * | projectRules#severities   | project   |                  | no      | config | empty      | exists, ruleKnown, memberOf ruleSeverities            |
 *
 * Every check: severity error, overridable false.
 * The directories and files of the project scope are read by the referential
 * phase; ws check compares them to the disk from T2 on.
 */
export const BaseReferential = {
	base: {
		"workspaceConfig.Dir": {
			scope: "workspace", path: ".ws/",
			managed: true, nature: "config", whenAbsent: "missing",
			check: [
				{ kind: "exists", severity: "error", overridable: false }
			]
		},
		workspaceConfig: {
			scope: "workspace", path: ".ws/wsc.json",
			managed: true, nature: "config", whenAbsent: "missing",
			check: [
				{ kind: "exists", severity: "error", overridable: false },
				{ kind: "json", severity: "error", overridable: false },
				{ kind: "knownKeys", severity: "error", overridable: false },
				{ kind: "sameContent", severity: "error", overridable: false }
			]
		},
		"workspaceConfig#version": {
			scope: "workspace",
			managed: true, nature: "config", whenAbsent: "missing",
			check: [
				{ kind: "exists", severity: "error", overridable: false },
				{ kind: "equals", value: WSC_WORKSPACE_CONFIG_VERSION, severity: "error", overridable: false }
			]
		},
		"workspaceConfig#name": {
			scope: "workspace",
			managed: true, nature: "config", whenAbsent: "missing",
			check: [
				{ kind: "exists", severity: "error", overridable: false },
				{ kind: "pattern", pattern: "workspaceName", on: "value", severity: "error", overridable: false },
				{ kind: "equalsDirName", severity: "error", overridable: false }
			]
		},
		"workspaceConfig#features": {
			scope: "workspace",
			managed: true, nature: "config", whenAbsent: "missing",
			check: [
				{ kind: "exists", severity: "error", overridable: false },
				{ kind: "memberOf", list: "workspaceFeatures", on: "items", severity: "error", overridable: false },
				{ kind: "unique", severity: "error", overridable: false }
			]
		},
		workspaceRules: {
			scope: "workspace", path: ".ws/rules.json",
			managed: false, nature: "config", whenAbsent: "empty",
			check: [
				{ kind: "exists", severity: "error", overridable: false },
				{ kind: "json", severity: "error", overridable: false },
				{ kind: "knownKeys", severity: "error", overridable: false }
			]
		},
		"workspaceRules#version": {
			scope: "workspace",
			managed: false, nature: "config", whenAbsent: "missing",
			check: [
				{ kind: "exists", severity: "error", overridable: false },
				{ kind: "equals", value: WSC_RULES_CONFIG_VERSION, severity: "error", overridable: false }
			]
		},
		"workspaceRules#severities": {
			scope: "workspace",
			managed: false, nature: "config", whenAbsent: "empty",
			check: [
				{ kind: "exists", severity: "error", overridable: false },
				{ kind: "ruleKnown", severity: "error", overridable: false },
				{ kind: "memberOf", list: "ruleSeverities", on: "subValues", severity: "error", overridable: false }
			]
		},
		"workspaceState.Dir": {
			scope: "workspace", path: ".ws/.state/",
			managed: true, nature: "local", whenAbsent: "empty",
			check: [
				{ kind: "exists", severity: "error", overridable: false }
			]
		},
		"projects.Dir": {
			scope: "workspace", path: "projects/",
			managed: true, nature: "config", whenAbsent: "empty",
			check: [
				{ kind: "exists", severity: "error", overridable: false }
			]
		},
		"projectConfig.Dir": {
			scope: "project", path: ".pj/",
			managed: true, nature: "config", whenAbsent: "missing",
			check: [
				{ kind: "exists", severity: "error", overridable: false }
			]
		},
		projectConfig: {
			scope: "project", path: ".pj/project.json",
			managed: true, nature: "config", whenAbsent: "missing",
			check: [
				{ kind: "exists", severity: "error", overridable: false },
				{ kind: "json", severity: "error", overridable: false },
				{ kind: "knownKeys", severity: "error", overridable: false },
				{ kind: "sameContent", severity: "error", overridable: false }
			]
		},
		"projectConfig#version": {
			scope: "project",
			managed: true, nature: "config", whenAbsent: "missing",
			check: [
				{ kind: "exists", severity: "error", overridable: false },
				{ kind: "equals", value: WSC_PROJECT_CONFIG_VERSION, severity: "error", overridable: false }
			]
		},
		"projectConfig#name": {
			scope: "project",
			managed: true, nature: "config", whenAbsent: "missing",
			check: [
				{ kind: "exists", severity: "error", overridable: false },
				{ kind: "pattern", pattern: "projectName", on: "value", severity: "error", overridable: false },
				{ kind: "equalsDirName", severity: "error", overridable: false }
			]
		},
		"projectConfig#ecosystem": {
			scope: "project",
			managed: true, nature: "config", whenAbsent: "missing",
			check: [
				{ kind: "exists", severity: "error", overridable: false },
				{ kind: "memberOf", list: "ecosystems", on: "value", severity: "error", overridable: false }
			]
		},
		"projectConfig#language": {
			scope: "project",
			managed: true, nature: "config", whenAbsent: "missing",
			check: [
				{ kind: "exists", severity: "error", overridable: false },
				{ kind: "memberOf", list: "ecosystemLanguages", on: "value", severity: "error", overridable: false }
			]
		},
		"projectConfig#features": {
			scope: "project",
			managed: true, nature: "config", whenAbsent: "missing",
			check: [
				{ kind: "exists", severity: "error", overridable: false },
				{ kind: "memberOf", list: "projectFeatures", on: "items", severity: "error", overridable: false },
				{ kind: "unique", severity: "error", overridable: false }
			]
		},
		"projectConfig#concepts": {
			scope: "project",
			managed: true, nature: "config", whenAbsent: "empty",
			check: [
				{ kind: "exists", severity: "error", overridable: false },
				{ kind: "memberOf", list: "projectConcepts", on: "keys", severity: "error", overridable: false },
				{ kind: "pattern", pattern: "conceptPath", on: "values", severity: "error", overridable: false }
			]
		},
		projectRules: {
			scope: "project", path: ".pj/rules.json",
			managed: false, nature: "config", whenAbsent: "empty",
			check: [
				{ kind: "exists", severity: "error", overridable: false },
				{ kind: "json", severity: "error", overridable: false },
				{ kind: "knownKeys", severity: "error", overridable: false }
			]
		},
		"projectRules#version": {
			scope: "project",
			managed: false, nature: "config", whenAbsent: "missing",
			check: [
				{ kind: "exists", severity: "error", overridable: false },
				{ kind: "equals", value: WSC_RULES_CONFIG_VERSION, severity: "error", overridable: false }
			]
		},
		"projectRules#severities": {
			scope: "project",
			managed: false, nature: "config", whenAbsent: "empty",
			check: [
				{ kind: "exists", severity: "error", overridable: false },
				{ kind: "ruleKnown", severity: "error", overridable: false },
				{ kind: "memberOf", list: "ruleSeverities", on: "subValues", severity: "error", overridable: false }
			]
		}
	}
} as const satisfies ReferentialTables;

/**
 * Every referential table WSC knows, by declarer. The base today; ts, lint...
 * later, each in its own constant, added here. An entry name is unique among all of them.
 */
export const Referentials = {
	...BaseReferential
} as const satisfies ReferentialTables;

/**
 * THE SCOPES: where the entries of a scope apply. A scope directory (the
 * workspace root, a project directory) is a base directory holding the marker
 * of the scope (a directory entry of that scope).
 *
 * | scope     | base                                       | marker              |
 * | --------- | ------------------------------------------ | ------------------- |
 * | workspace | the target workspace root                  | workspaceConfig.Dir |
 * | project   | each direct sub-directory of projects.Dir  | projectConfig.Dir   |
 *
 * - base "target": the workspace the command runs on (found by its marker: TargetManager),
 * - base "childrenOf": each direct sub-directory of that directory entry holding the marker;
 *   one without it is not a scope directory (listed as unmanaged).
 *
 * The path of an entry is relative to the base of its scope.
 */
export const ReferentialScopes = {
	workspace: { base: { kind: "target" }, marker: "workspaceConfig.Dir" },
	project: { base: { kind: "childrenOf", dir: "projects.Dir" }, marker: "projectConfig.Dir" }
} as const satisfies Record<ReferentialScopeId, ReferentialScopeSpecs<Extract<keyof typeof BaseReferential.base, ReferentialDirName>>>;

/**
 * THE MODEL FILES OF EACH SCOPE: the files the app reads typed (their
 * schema turns them into WSCWorkspaceConfig, WSCProjectConfig, WSCRulesConfig).
 *
 * - config: the model of the scope (.ws/wsc.json, .pj/project.json), always present
 *   (whenAbsent "missing" in the table),
 * - rules: the rule overrides of the scope (.ws/rules.json, .pj/rules.json),
 *   absent = empty (whenAbsent "empty" in the table).
 */
export const ScopeModelFiles = {
	workspace: { config: "workspaceConfig", rules: "workspaceRules" },
	project: { config: "projectConfig", rules: "projectRules" }
} as const satisfies Record<ReferentialScopeId, { config: ReferentialFileId; rules: ReferentialRulesFileId }>;

/**
 * The only part of a project in v1: at the project root.
 * Concept instances are already indexed by (project, part).
 */
export const ProjectRootPart = "root";
