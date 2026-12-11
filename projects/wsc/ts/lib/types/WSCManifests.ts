/**
 * Consistency of a WSC name with the package manifest of the same
 * directory (workspace root or project): both must declare the same name,
 * so that the workspace stays readable and usable without WSC.
 * `file`: manifest file name (package.json for pnpm), in the checked directory.
 */
export type ManifestIssue =
	| { kind: "manifestMissing"; file: string }
	| { kind: "manifestInvalid"; file: string }
	| { kind: "manifestMismatch"; file: string; expected: string; found: string };
