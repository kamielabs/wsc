import type { ReferentialFileId, ReferentialPatternId, ReferentialRulesFileId, ReferentialScopeId, ReferentialScopeSpec, ReferentialTable } from "@types";

/**
 * Format versions of the referential files. Another version is reported as
 * unsupported (check "equals" of the *Version lines below).
 * They stay 1 until a release: only used for migration plans afterwards.
 */
export const WSC_WORKSPACE_CONFIG_VERSION = 1;
export const WSC_PROJECT_CONFIG_VERSION = 1;
export const WSC_RULES_CONFIG_VERSION = 1;

/**
 * Patterns a `pattern` check names (by id, column "check" of the table).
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
 * THE REFERENTIAL OF THE WSC BASE: what every workspace has, guaranteed by WSC.
 * One line per thing WSC manages; the line name is its id (the rule id shown
 * in the findings, the only key rules.json may name). Nothing about .ws/, .pj/
 * or projects/ is written anywhere else: the code reads it from here
 * (ReferentialHelpers.markers) and from the scopes below (ReferentialScopes).
 *
 * Columns (@types ReferentialLineSpec):
 * - scope       workspace | project (@data ReferentialScopes: where the line applies, its base directory)
 * - type        dir | file: on disk, at `path` | prop: the key `key` of the JSON file line `file`
 * - path        dir/file: relative to the base of the scope; a dir ends with "/"
 * - file, key   prop: the name of its file line (a relation between two lines), the JSON key
 * - managed     true: WSC writes it; false: the dev writes it, WSC reads and checks it
 * - nature      what it is (config = versioned, local = this machine only)
 * - whenAbsent  missing: absence is a gap; empty: absence = empty content, never a gap
 * - check       checked when present, in order (@types ReferentialCheck, one helper each)
 * - severity    severity of a gap
 * - overridable false everywhere: the base of WSC is never overridden (kame 17/12)
 *
 * When each line is checked:
 * - the file lines holding prop lines (the model files) and their prop lines:
 *   phase referential, on each directory of their scope; the first failing line
 *   stops the run (the model is unusable: the activation phase reads it),
 * - dir and file lines of the workspace scope: phase plan, against the disk (findings).
 *
 * | name                     | scope     | type | path / file#key                | managed | nature | whenAbsent | check                                |
 * | ------------------------ | --------- | ---- | ------------------------------ | ------- | ------ | ---------- | ------------------------------------ |
 * | workspaceConfigDir       | workspace | dir  | .ws/                           | yes     | config | missing    | exists                               |
 * | workspaceConfigFile      | workspace | file | .ws/wsc.json                   | yes     | config | missing    | exists, json                         |
 * | workspaceConfigVersion   | workspace | prop | workspaceConfigFile#version    | yes     | config | missing    | equals 1                             |
 * | workspaceConfigName      | workspace | prop | workspaceConfigFile#name       | yes     | config | missing    | pattern workspaceName, equalsDirName |
 * | workspaceConfigFeatures  | workspace | prop | workspaceConfigFile#features   | yes     | config | missing    | memberOf workspaceFeatures, unique   |
 * | workspaceRulesFile       | workspace | file | .ws/rules.json                 | no      | config | empty      | exists, json                         |
 * | workspaceRulesVersion    | workspace | prop | workspaceRulesFile#version     | no      | config | missing    | equals 1                             |
 * | workspaceRulesSeverities | workspace | prop | workspaceRulesFile#severities  | no      | config | empty      | ruleKnown, memberOf ruleSeverities   |
 * | workspaceStateDir        | workspace | dir  | .ws/.state/                    | yes     | local  | empty      | exists                               |
 * | projectsDir              | workspace | dir  | projects/                      | yes     | config | empty      | exists                               |
 * | projectConfigDir         | project   | dir  | .pj/                           | yes     | config | missing    | exists                               |
 * | projectConfigFile        | project   | file | .pj/project.json               | yes     | config | missing    | exists, json                         |
 * | projectConfigVersion     | project   | prop | projectConfigFile#version      | yes     | config | missing    | equals 1                             |
 * | projectConfigName        | project   | prop | projectConfigFile#name         | yes     | config | missing    | pattern projectName, equalsDirName   |
 * | projectConfigEcosystem   | project   | prop | projectConfigFile#ecosystem    | yes     | config | missing    | memberOf ecosystems                  |
 * | projectConfigLanguage    | project   | prop | projectConfigFile#language     | yes     | config | missing    | memberOf ecosystemLanguages          |
 * | projectConfigFeatures    | project   | prop | projectConfigFile#features     | yes     | config | missing    | memberOf projectFeatures, unique     |
 * | projectConfigConcepts    | project   | prop | projectConfigFile#concepts     | yes     | config | empty      | memberOf projectConcepts, pattern    |
 * | projectRulesFile         | project   | file | .pj/rules.json                 | no      | config | empty      | exists, json                         |
 * | projectRulesVersion      | project   | prop | projectRulesFile#version       | no      | config | missing    | equals 1                             |
 * | projectRulesSeverities   | project   | prop | projectRulesFile#severities    | no      | config | empty      | ruleKnown, memberOf ruleSeverities   |
 *
 * Every line: severity error, overridable false.
 * The dir and file lines of the project scope are read by the referential
 * phase; ws check compares them to the disk from T2 on.
 */
export const BaseReferential = {
	component: "base",
	lines: {
		workspaceConfigDir:       { scope: "workspace", type: "dir",  path: ".ws/",                                    managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "exists" }],                                                                                            severity: "error", overridable: false },
		workspaceConfigFile:      { scope: "workspace", type: "file", path: ".ws/wsc.json",                            managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "exists" }, { kind: "json" }],                                                                          severity: "error", overridable: false },
		workspaceConfigVersion:   { scope: "workspace", type: "prop", file: "workspaceConfigFile", key: "version",    managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "equals", value: WSC_WORKSPACE_CONFIG_VERSION }],                                                       severity: "error", overridable: false },
		workspaceConfigName:      { scope: "workspace", type: "prop", file: "workspaceConfigFile", key: "name",       managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "pattern", pattern: "workspaceName", on: "value" }, { kind: "equalsDirName" }],                       severity: "error", overridable: false },
		workspaceConfigFeatures:  { scope: "workspace", type: "prop", file: "workspaceConfigFile", key: "features",   managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "memberOf", list: "workspaceFeatures", on: "items" }, { kind: "unique" }],                           severity: "error", overridable: false },
		workspaceRulesFile:       { scope: "workspace", type: "file", path: ".ws/rules.json",                          managed: false, nature: "config", whenAbsent: "empty",   check: [{ kind: "exists" }, { kind: "json" }],                                                                          severity: "error", overridable: false },
		workspaceRulesVersion:    { scope: "workspace", type: "prop", file: "workspaceRulesFile", key: "version",     managed: false, nature: "config", whenAbsent: "missing", check: [{ kind: "equals", value: WSC_RULES_CONFIG_VERSION }],                                                           severity: "error", overridable: false },
		workspaceRulesSeverities: { scope: "workspace", type: "prop", file: "workspaceRulesFile", key: "severities",  managed: false, nature: "config", whenAbsent: "empty",   check: [{ kind: "ruleKnown" }, { kind: "memberOf", list: "ruleSeverities", on: "values" }],                            severity: "error", overridable: false },
		workspaceStateDir:        { scope: "workspace", type: "dir",  path: ".ws/.state/",                             managed: true,  nature: "local",  whenAbsent: "empty",   check: [{ kind: "exists" }],                                                                                            severity: "error", overridable: false },
		projectsDir:              { scope: "workspace", type: "dir",  path: "projects/",                               managed: true,  nature: "config", whenAbsent: "empty",   check: [{ kind: "exists" }],                                                                                            severity: "error", overridable: false },
		projectConfigDir:         { scope: "project",   type: "dir",  path: ".pj/",                                    managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "exists" }],                                                                                            severity: "error", overridable: false },
		projectConfigFile:        { scope: "project",   type: "file", path: ".pj/project.json",                        managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "exists" }, { kind: "json" }],                                                                          severity: "error", overridable: false },
		projectConfigVersion:     { scope: "project",   type: "prop", file: "projectConfigFile", key: "version",      managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "equals", value: WSC_PROJECT_CONFIG_VERSION }],                                                         severity: "error", overridable: false },
		projectConfigName:        { scope: "project",   type: "prop", file: "projectConfigFile", key: "name",         managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "pattern", pattern: "projectName", on: "value" }, { kind: "equalsDirName" }],                         severity: "error", overridable: false },
		projectConfigEcosystem:   { scope: "project",   type: "prop", file: "projectConfigFile", key: "ecosystem",    managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "memberOf", list: "ecosystems", on: "value" }],                                                         severity: "error", overridable: false },
		projectConfigLanguage:    { scope: "project",   type: "prop", file: "projectConfigFile", key: "language",     managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "memberOf", list: "ecosystemLanguages", on: "value" }],                                                 severity: "error", overridable: false },
		projectConfigFeatures:    { scope: "project",   type: "prop", file: "projectConfigFile", key: "features",     managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "memberOf", list: "projectFeatures", on: "items" }, { kind: "unique" }],                             severity: "error", overridable: false },
		projectConfigConcepts:    { scope: "project",   type: "prop", file: "projectConfigFile", key: "concepts",     managed: true,  nature: "config", whenAbsent: "empty",   check: [{ kind: "memberOf", list: "projectConcepts", on: "keys" }, { kind: "pattern", pattern: "conceptPath", on: "values" }], severity: "error", overridable: false },
		projectRulesFile:         { scope: "project",   type: "file", path: ".pj/rules.json",                          managed: false, nature: "config", whenAbsent: "empty",   check: [{ kind: "exists" }, { kind: "json" }],                                                                          severity: "error", overridable: false },
		projectRulesVersion:      { scope: "project",   type: "prop", file: "projectRulesFile", key: "version",       managed: false, nature: "config", whenAbsent: "missing", check: [{ kind: "equals", value: WSC_RULES_CONFIG_VERSION }],                                                           severity: "error", overridable: false },
		projectRulesSeverities:   { scope: "project",   type: "prop", file: "projectRulesFile", key: "severities",    managed: false, nature: "config", whenAbsent: "empty",   check: [{ kind: "ruleKnown" }, { kind: "memberOf", list: "ruleSeverities", on: "values" }],                            severity: "error", overridable: false }
	}
} as const satisfies ReferentialTable;

/**
 * THE SCOPES: where the lines of a scope apply. A scope directory (the
 * workspace root, a project directory) is a base directory holding the marker
 * of the scope (a dir line of that scope).
 *
 * | scope     | base                                          | marker             |
 * | --------- | --------------------------------------------- | ------------------ |
 * | workspace | the target workspace root                     | workspaceConfigDir |
 * | project   | each direct sub-directory of the line projectsDir | projectConfigDir |
 *
 * - base "target": the workspace the command runs on (found by its marker: TargetManager),
 * - base "childrenOf": each direct sub-directory of that dir line holding the marker;
 *   one without it is not a scope directory (listed as unmanaged).
 *
 * A path of a line is relative to the base of its scope.
 */
export const ReferentialScopes = {
	workspace: { base: { kind: "target" }, marker: "workspaceConfigDir" },
	project: { base: { kind: "childrenOf", line: "projectsDir" }, marker: "projectConfigDir" }
} as const satisfies Record<ReferentialScopeId, ReferentialScopeSpec<keyof typeof BaseReferential.lines>>;

/**
 * THE MODEL FILES OF EACH SCOPE: the file lines the app reads typed (their
 * schema turns them into WSCWorkspaceConfig, WSCProjectConfig, WSCRulesConfig).
 *
 * - config: the model of the scope (.ws/wsc.json, .pj/project.json), always present
 *   (whenAbsent "missing" in the table),
 * - rules: the rule overrides of the scope (.ws/rules.json, .pj/rules.json),
 *   absent = empty (whenAbsent "empty" in the table).
 */
export const ScopeModelFiles = {
	workspace: { config: "workspaceConfigFile", rules: "workspaceRulesFile" },
	project: { config: "projectConfigFile", rules: "projectRulesFile" }
} as const satisfies Record<ReferentialScopeId, { config: ReferentialFileId; rules: ReferentialRulesFileId }>;

/**
 * Every referential table WSC knows: ruleKnown looks a rule name up here.
 * The base today; ts, lint... later, each with its own table.
 */
export const ReferentialTables = [BaseReferential] as const satisfies readonly ReferentialTable[];

/**
 * The only part of a project in v1: at the project root.
 * Concept instances are already indexed by (project, part).
 */
export const ProjectRootPart = "root";
