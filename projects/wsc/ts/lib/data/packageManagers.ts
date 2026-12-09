import type { GitignoreSection } from "@types";

/**
 * Package managers supported by WSC (persisted in `.ws/wsc.json`).
 */
export const PackageManagerNames = ["pnpm"] as const;

/**
 * pnpm `.gitignore` rules at the workspace root.
 */
export const PnpmGitignore: GitignoreSection = {
	title: "pnpm",
	required: [{
		pattern: "node_modules/",
		severity: "error",
		reason: "gitignoreReasonNodeModules"
	}],
	recommended: [
		".pnpm-store/",
		"pnpm-debug.log*"
	]
};
