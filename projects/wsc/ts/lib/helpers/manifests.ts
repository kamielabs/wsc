import type { PackageManagerProvider } from "@providers/PackageManager";
import type { ManifestIssue, RuleRef, TextRef, WSPinIssue } from "@types";

/**
 * Compares a WSC name with the name declared by the package manifest of
 * the same directory. Read only.
 *
 * @param rule - The rule a different name breaks (workspace or project name).
 * @returns the issue, undefined when both names are identical.
 */
export const manifestIssue = (packageManager: PackageManagerProvider, dir: string, expected: string, rule: RuleRef): ManifestIssue | undefined => {
	const manifest = packageManager.manifestName(dir);
	const file = packageManager.manifestFile;

	if (!manifest.ok) {
		return manifest.reason === "missing"
			? { kind: "manifestMissing", file }
			: { kind: "manifestInvalid", file };
	}

	return manifest.name === expected
		? undefined
		: { kind: "manifestMismatch", file, expected, found: manifest.name, rule };
};

/**
 * One line of a workspace check for the package manager pin
 * (missing: rule workspace.manifest.packageManager, other manager: error).
 */
export const pinIssueText = (issue: WSPinIssue): TextRef => {
	switch (issue.kind) {
		case "missing": return { key: "checkItemPinMissing", values: { file: issue.file, packageManager: issue.packageManager } };
		case "otherManager": return { key: "checkItemPinOtherManager", values: { file: issue.file, packageManager: issue.packageManager, pin: issue.pin } };
	}
};
