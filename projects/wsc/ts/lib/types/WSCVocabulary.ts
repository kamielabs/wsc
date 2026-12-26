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
 * and how bad it is when the exclusions say the opposite. Each one explained in @data Natures.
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

/**
 * What an absence means, for a declared file, directory or JSON key (model, fixed by WSC):
 * - missing: it must be there; absent = a gap (a finding, or a read failure for a referential file),
 * - empty: absent = its empty content (no override, no entry); never a finding.
 *
 * The dev's opinion on a gap is a separate axis: its severity (error | warning | off, rules.json).
 * Something WSC does not manage is simply not declared.
 */
export type WhenAbsent = "missing" | "empty";

export type ProjectConceptId = (typeof ProjectConceptIds)[number];
export type WorkspaceConceptId = (typeof WorkspaceConceptIds)[number];

export type ProjectPartId = typeof ProjectRootPart;
