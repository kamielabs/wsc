import type { RuleRef } from "@types";

/**
 * Consistency of a WSC name with the package manifest of the same
 * directory (workspace root or project): both must declare the same name,
 * so that the workspace stays readable and usable without WSC.
 * `file`: manifest file name (package.json for pnpm), in the checked directory.
 * A missing or invalid manifest breaks no rule (WSC invariant, always an
 * error); a different name breaks `rule` (workspace.manifest.name, project.manifest.name).
 */
export type ManifestIssue =
	| { kind: "manifestMissing"; file: string }
	| { kind: "manifestInvalid"; file: string }
	| { kind: "manifestMismatch"; file: string; expected: string; found: string; rule: RuleRef };
