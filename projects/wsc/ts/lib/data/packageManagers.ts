import type { GitignoreSection } from "@types";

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
