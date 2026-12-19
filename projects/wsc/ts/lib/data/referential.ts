import type { ReferentialPatternId, ReferentialTable } from "@types";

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
 * (ReferentialHelpers.markers).
 *
 * Columns (@types ReferentialLine):
 * - type        dir | file | prop (a prop is a key of a JSON file: "<file>#<key>")
 * - path        <root>/... = workspace scope, <project>/... = each project; a dir ends with "/"
 * - managed     true: WSC writes it; false: the dev writes it, WSC reads and checks it
 * - nature      what it is (config = versioned, local = this machine only)
 * - whenAbsent  missing: absence is a gap; empty: absence = empty content, never a gap
 * - check       checked when present, in order (@types ReferentialCheck, one helper each)
 * - severity    severity of a gap
 * - overridable false everywhere: the base of WSC is never overridden (kame 17/12)
 *
 * When each line is checked:
 * - file lines of the model and their prop lines: phase referential, on the
 *   content of the model files; the first failing line stops the run (the
 *   model is unusable: activation needs it),
 * - dir and file lines of the workspace scope: phase plan, against the disk (findings).
 *
 * | name                     | type | path                                 | managed | nature | whenAbsent | check                                  |
 * | ------------------------ | ---- | ------------------------------------ | ------- | ------ | ---------- | -------------------------------------- |
 * | workspaceConfigDir       | dir  | <root>/.ws/                          | yes     | config | missing    | exists                                 |
 * | workspaceConfigFile      | file | <root>/.ws/wsc.json                  | yes     | config | missing    | exists, json                           |
 * | workspaceConfigVersion   | prop | <root>/.ws/wsc.json#version          | yes     | config | missing    | equals 1                               |
 * | workspaceConfigName      | prop | <root>/.ws/wsc.json#name             | yes     | config | missing    | pattern workspaceName, equalsDirName   |
 * | workspaceConfigFeatures  | prop | <root>/.ws/wsc.json#features         | yes     | config | missing    | memberOf workspaceFeatures, unique     |
 * | workspaceRulesFile       | file | <root>/.ws/rules.json                | no      | config | empty      | exists, json                           |
 * | workspaceRulesVersion    | prop | <root>/.ws/rules.json#version        | no      | config | missing    | equals 1                               |
 * | workspaceRulesSeverities | prop | <root>/.ws/rules.json#severities     | no      | config | empty      | ruleKnown, memberOf ruleSeverities     |
 * | workspaceStateDir        | dir  | <root>/.ws/.state/                   | yes     | local  | empty      | exists                                 |
 * | projectsDir              | dir  | <root>/projects/                     | yes     | config | empty      | exists                                 |
 * | projectConfigDir         | dir  | <project>/.pj/                       | yes     | config | missing    | exists                                 |
 * | projectConfigFile        | file | <project>/.pj/project.json           | yes     | config | missing    | exists, json                           |
 * | projectConfigVersion     | prop | <project>/.pj/project.json#version   | yes     | config | missing    | equals 1                               |
 * | projectConfigName        | prop | <project>/.pj/project.json#name      | yes     | config | missing    | pattern projectName, equalsDirName     |
 * | projectConfigEcosystem   | prop | <project>/.pj/project.json#ecosystem | yes     | config | missing    | memberOf ecosystems                    |
 * | projectConfigLanguage    | prop | <project>/.pj/project.json#language  | yes     | config | missing    | memberOf ecosystemLanguages            |
 * | projectConfigFeatures    | prop | <project>/.pj/project.json#features  | yes     | config | missing    | memberOf projectFeatures, unique       |
 * | projectConfigConcepts    | prop | <project>/.pj/project.json#concepts  | yes     | config | empty      | memberOf projectConcepts, pattern      |
 * | projectRulesFile         | file | <project>/.pj/rules.json             | no      | config | empty      | exists, json                           |
 * | projectRulesVersion      | prop | <project>/.pj/rules.json#version     | no      | config | missing    | equals 1                               |
 * | projectRulesSeverities   | prop | <project>/.pj/rules.json#severities  | no      | config | empty      | ruleKnown, memberOf ruleSeverities     |
 *
 * Every line: severity error, overridable false.
 * The dir and file lines of the project scope are read by the referential
 * phase; ws check compares them to the disk from T2 on.
 */
export const BaseReferential = {
	component: "base",
	lines: {
		workspaceConfigDir:       { type: "dir",  path: "<root>/.ws/",                          managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "exists" }],                                                                                            severity: "error", overridable: false },
		workspaceConfigFile:      { type: "file", path: "<root>/.ws/wsc.json",                  managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "exists" }, { kind: "json" }],                                                                          severity: "error", overridable: false },
		workspaceConfigVersion:   { type: "prop", path: "<root>/.ws/wsc.json#version",          managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "equals", value: WSC_WORKSPACE_CONFIG_VERSION }],                                                       severity: "error", overridable: false },
		workspaceConfigName:      { type: "prop", path: "<root>/.ws/wsc.json#name",             managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "pattern", pattern: "workspaceName", on: "value" }, { kind: "equalsDirName" }],                       severity: "error", overridable: false },
		workspaceConfigFeatures:  { type: "prop", path: "<root>/.ws/wsc.json#features",         managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "memberOf", list: "workspaceFeatures", on: "items" }, { kind: "unique" }],                           severity: "error", overridable: false },
		workspaceRulesFile:       { type: "file", path: "<root>/.ws/rules.json",                managed: false, nature: "config", whenAbsent: "empty",   check: [{ kind: "exists" }, { kind: "json" }],                                                                          severity: "error", overridable: false },
		workspaceRulesVersion:    { type: "prop", path: "<root>/.ws/rules.json#version",        managed: false, nature: "config", whenAbsent: "missing", check: [{ kind: "equals", value: WSC_RULES_CONFIG_VERSION }],                                                           severity: "error", overridable: false },
		workspaceRulesSeverities: { type: "prop", path: "<root>/.ws/rules.json#severities",     managed: false, nature: "config", whenAbsent: "empty",   check: [{ kind: "ruleKnown" }, { kind: "memberOf", list: "ruleSeverities", on: "values" }],                            severity: "error", overridable: false },
		workspaceStateDir:        { type: "dir",  path: "<root>/.ws/.state/",                   managed: true,  nature: "local",  whenAbsent: "empty",   check: [{ kind: "exists" }],                                                                                            severity: "error", overridable: false },
		projectsDir:              { type: "dir",  path: "<root>/projects/",                     managed: true,  nature: "config", whenAbsent: "empty",   check: [{ kind: "exists" }],                                                                                            severity: "error", overridable: false },
		projectConfigDir:         { type: "dir",  path: "<project>/.pj/",                       managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "exists" }],                                                                                            severity: "error", overridable: false },
		projectConfigFile:        { type: "file", path: "<project>/.pj/project.json",           managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "exists" }, { kind: "json" }],                                                                          severity: "error", overridable: false },
		projectConfigVersion:     { type: "prop", path: "<project>/.pj/project.json#version",   managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "equals", value: WSC_PROJECT_CONFIG_VERSION }],                                                         severity: "error", overridable: false },
		projectConfigName:        { type: "prop", path: "<project>/.pj/project.json#name",      managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "pattern", pattern: "projectName", on: "value" }, { kind: "equalsDirName" }],                         severity: "error", overridable: false },
		projectConfigEcosystem:   { type: "prop", path: "<project>/.pj/project.json#ecosystem", managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "memberOf", list: "ecosystems", on: "value" }],                                                         severity: "error", overridable: false },
		projectConfigLanguage:    { type: "prop", path: "<project>/.pj/project.json#language",  managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "memberOf", list: "ecosystemLanguages", on: "value" }],                                                 severity: "error", overridable: false },
		projectConfigFeatures:    { type: "prop", path: "<project>/.pj/project.json#features",  managed: true,  nature: "config", whenAbsent: "missing", check: [{ kind: "memberOf", list: "projectFeatures", on: "items" }, { kind: "unique" }],                             severity: "error", overridable: false },
		projectConfigConcepts:    { type: "prop", path: "<project>/.pj/project.json#concepts",  managed: true,  nature: "config", whenAbsent: "empty",   check: [{ kind: "memberOf", list: "projectConcepts", on: "keys" }, { kind: "pattern", pattern: "conceptPath", on: "values" }], severity: "error", overridable: false },
		projectRulesFile:         { type: "file", path: "<project>/.pj/rules.json",             managed: false, nature: "config", whenAbsent: "empty",   check: [{ kind: "exists" }, { kind: "json" }],                                                                          severity: "error", overridable: false },
		projectRulesVersion:      { type: "prop", path: "<project>/.pj/rules.json#version",     managed: false, nature: "config", whenAbsent: "missing", check: [{ kind: "equals", value: WSC_RULES_CONFIG_VERSION }],                                                           severity: "error", overridable: false },
		projectRulesSeverities:   { type: "prop", path: "<project>/.pj/rules.json#severities",  managed: false, nature: "config", whenAbsent: "empty",   check: [{ kind: "ruleKnown" }, { kind: "memberOf", list: "ruleSeverities", on: "values" }],                            severity: "error", overridable: false }
	}
} as const satisfies ReferentialTable;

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
