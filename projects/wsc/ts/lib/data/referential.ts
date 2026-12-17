import type { ReferentialFileId, ReferentialFileSpec } from "@types";

/**
 * Referential files: the workspace is described by .ws/ and the .pj/ of
 * each project, nothing else. This table is the whole list: ReferentialManager
 * reads them from it, `config show` and the traces name them from it.
 *
 * - scope: in which marker directory the file lives (workspace: .ws/, project: .pj/ of each project),
 * - file: its name inside that directory,
 * - whenAbsent: missing = the read fails (a whole referential is needed),
 *   empty = absent counts as the empty content (no override).
 *
 * Schema of each file: ReferentialManager binds the id to it (@schemas); the
 * complete format, with a real example, is in the comment of its type (@types WSCReferential).
 *
 * | id              | path             | whenAbsent | schema                | format             |
 * | --------------- | ---------------- | ---------- | --------------------- | ------------------ |
 * | workspaceConfig | .ws/wsc.json     | missing    | WorkspaceConfigSchema | WSCWorkspaceConfig |
 * | workspaceRules  | .ws/rules.json   | empty      | RulesConfigSchema     | WSCRulesConfig     |
 * | projectConfig   | .pj/project.json | missing    | ProjectConfigSchema   | WSCProjectConfig   |
 * | projectRules    | .pj/rules.json   | empty      | RulesConfigSchema     | WSCRulesConfig     |
 */
export const ReferentialFiles = {
	workspaceConfig: { scope: "workspace", file: "wsc.json", whenAbsent: "missing" },
	workspaceRules: { scope: "workspace", file: "rules.json", whenAbsent: "empty" },
	projectConfig: { scope: "project", file: "project.json", whenAbsent: "missing" },
	projectRules: { scope: "project", file: "rules.json", whenAbsent: "empty" }
} as const satisfies Record<ReferentialFileId, ReferentialFileSpec>;

/**
 * Directory of the projects, relative to the workspace root (fixed in v1).
 * A project is a direct sub-directory holding a project marker (.pj/).
 */
export const ProjectsDir = "projects";

/**
 * Format versions. Another version is reported as unsupported.
 * They stay 1 until a release: only used for migration plans afterwards.
 */
export const WSC_WORKSPACE_CONFIG_VERSION = 1;
export const WSC_PROJECT_CONFIG_VERSION = 1;
export const WSC_RULES_CONFIG_VERSION = 1;

/**
 * Workspace and project name: usable as a package name.
 */
export const WorkspaceNamePattern = /^[a-z0-9][a-z0-9._-]*$/;
export const ProjectNamePattern = /^[a-z0-9][a-z0-9._-]*$/;

/**
 * The only part of a project in v1: at the project root.
 * Concept instances are already indexed by (project, part).
 */
export const ProjectRootPart = "root";
