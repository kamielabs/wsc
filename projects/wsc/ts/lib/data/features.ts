/**
 * Features: functional roles, served by providers.
 *
 * Three activation modes, one list each:
 * - required by an ecosystem or a language (never declared by the dev),
 * - opt-in per project (`features` of .pj/project.json),
 * - opt-in per workspace (`features` of .ws/wsc.json).
 *
 * Which ecosystem or language requires which feature is declared later,
 * with the ecosystems themselves (not in the referential).
 */
export const RequiredFeatures = ["runtime", "packageManager", "exec"] as const;

export const ProjectFeatures = ["lint", "typecheck", "test", "bundle"] as const;

export const WorkspaceFeatures = ["vcs"] as const;
