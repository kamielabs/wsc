import type { ExclusionSet } from "@types";

/**
 * Package managers supported by WSC (persisted in `.ws/wsc.json`).
 */
export const PackageManagerNames = ["pnpm"] as const;

/**
 * pnpm exclusions at the workspace root.
 */
export const PnpmExclusions: ExclusionSet = {
	title: "pnpm",
	required: [{
		name: "node_modules",
		directory: true,
		severity: "error",
		reason: "exclusionReasonNodeModules"
	}],
	recommended: [
		{ name: ".pnpm-store", directory: true },
		{ name: "pnpm-debug.log*", directory: false }
	]
};
