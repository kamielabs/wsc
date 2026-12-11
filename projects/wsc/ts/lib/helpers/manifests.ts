import type { PackageManagerProvider } from "@providers/PackageManager";
import type { ManifestIssue } from "@types";

/**
 * Compares a WSC name with the name declared by the package manifest of
 * the same directory. Read only.
 *
 * @returns the issue, undefined when both names are identical.
 */
export const manifestIssue = (packageManager: PackageManagerProvider, dir: string, expected: string): ManifestIssue | undefined => {
	const manifest = packageManager.manifestName(dir);
	const file = packageManager.manifestFile;

	if (!manifest.ok) {
		return manifest.reason === "missing"
			? { kind: "manifestMissing", file }
			: { kind: "manifestInvalid", file };
	}

	return manifest.name === expected
		? undefined
		: { kind: "manifestMismatch", file, expected, found: manifest.name };
};
