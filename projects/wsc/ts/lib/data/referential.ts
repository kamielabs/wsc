/**
 * Referential files: the workspace is described by .ws/ and the
 * .pj/ of each project, nothing else.
 */

// .ws/
export const WorkspaceConfigFile = "wsc.json";
export const WorkspaceRulesFile = "rules.json";

// .pj/
export const ProjectConfigFile = "project.json";
export const ProjectRulesFile = "rules.json";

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
