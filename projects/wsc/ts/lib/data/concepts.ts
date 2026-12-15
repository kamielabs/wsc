import type { Language, Nature, ProjectConceptId } from "@types";

/**
 * Project concepts holding a value: one instance per project part,
 * resolved as: language default < override in .pj/project.json (`concepts`).
 *
 * Values are directories relative to the part directory.
 */
export const ProjectConcepts = {
	"project.sources": {
		nature: "source",
		defaults: { js: "js", ts: "ts" }
	},
	"project.distribution": {
		nature: "generated",
		defaults: { js: "dist", ts: "dist" }
	}
} as const satisfies Record<ProjectConceptId, { nature: Nature; defaults: Record<Language, string> }>;

/**
 * Ids of the project concepts holding a value (keys of ProjectConcepts).
 */
export const ProjectConceptIds = ["project.sources", "project.distribution"] as const;

/**
 * Workspace concepts: sets of entries guaranteed by a provider.
 * Not overridable by value; declared here so that every brick names them the same way.
 */
export const WorkspaceConceptIds = ["workspace.noise", "workspace.env", "workspace.pm"] as const;

/**
 * Value of a directory concept: relative, "/" separated, no "." nor ".." segment.
 */
export const ConceptPathPattern = /^(?!\.{1,2}(\/|$))[A-Za-z0-9_-][A-Za-z0-9._-]*(\/(?!\.{1,2}(\/|$))[A-Za-z0-9_-][A-Za-z0-9._-]*)*$/;
