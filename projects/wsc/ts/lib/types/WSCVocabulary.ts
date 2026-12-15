import type {
	Ecosystems,
	Languages,
	ProjectConceptIds,
	ProjectFeatures,
	ProjectRootPart,
	RequiredFeatures,
	RuleSeverities,
	WorkspaceConceptIds,
	WorkspaceFeatures
} from "@data";

/**
 * Socle vocabulary, derived from the data (@data): one word, one meaning.
 */

export type Ecosystem = (typeof Ecosystems)[number];

export type Language = (typeof Languages)[number];

export type RequiredFeature = (typeof RequiredFeatures)[number];
export type ProjectFeature = (typeof ProjectFeatures)[number];
export type WorkspaceFeature = (typeof WorkspaceFeatures)[number];
export type Feature = RequiredFeature | ProjectFeature | WorkspaceFeature;

/**
 * What an entry (a path) is: decides whether the version control keeps it,
 * and the default severity of a gap (Natures, @data).
 */
export type Nature =
	| "source"
	| "config"
	| "local"
	| "generated"
	| "noise"
	| "secret"
	| "dependencies";

export type RuleSeverity = (typeof RuleSeverities)[number];

export type ProjectConceptId = (typeof ProjectConceptIds)[number];
export type WorkspaceConceptId = (typeof WorkspaceConceptIds)[number];

export type ProjectPartId = typeof ProjectRootPart;
