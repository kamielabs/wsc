// Project files (inside the project marker directory)
export const ProjectConfigFile = "project.json";

/**
 * Current `.pj/project.json` format version.
 * Stays 1 until a release: only used for migration plans afterwards.
 */
export const WSC_PROJECT_CONFIG_VERSION = 1;

/**
 * Project name: usable as a package name (same rule as a workspace name).
 */
export const ProjectNamePattern = /^[a-z0-9][a-z0-9._-]*$/;

/**
 * Project types WSC knows: one language per project.
 * A type is listed only once WSC can handle it (toolchain provider).
 */
export const ProjectTypes = ["ts"] as const;
