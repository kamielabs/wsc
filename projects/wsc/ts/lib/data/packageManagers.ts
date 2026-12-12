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

/**
 * pnpm files and settings WSC reads and writes:
 * - workspaceFile: workspace settings (packages, allowBuilds);
 * - buildsKey: dependency build decisions (pnpm 11: map name → allowed).
 */
export const PnpmFiles = {
	workspaceFile: "pnpm-workspace.yaml",
	buildsKey: "allowBuilds"
} as const;

/**
 * A package manager version as printed by `<manager> --version`.
 */
export const PackageManagerVersionPattern = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.+-]+)?$/;
