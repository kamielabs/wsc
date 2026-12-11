import type { LanguageReferentials, ToolSpec } from "@types";

/**
 * Capabilities WSC orchestrates: generic roles, independent of any tool
 * and any language. Each one is a CLI module (`wsc lint`) and the name of
 * the package script WSC runs for it (`pnpm run lint`).
 * More come with T2 (typecheck, build, test).
 */
export const ToolchainCapabilities = ["lint"] as const;

/**
 * Tools WSC knows. A tool fills one capability; its behaviour lives in
 * its provider (@providers/Tool).
 */
export const ToolNames = ["eslint"] as const;

/**
 * What each tool fills and for which languages: checked against the
 * language referentials at type level (a referential cannot name a tool
 * for a capability or a language it does not handle).
 */
export const ToolSpecs = {
	eslint: { capability: "lint", languages: ["ts"] }
} as const satisfies Record<(typeof ToolNames)[number], ToolSpec>;

/**
 * Language referentials: for each project type, each capability is
 * required, optional or not applicable, with the tool that fills it.
 */
export const LanguageReferentialsData: LanguageReferentials = {
	ts: {
		lint: { requirement: "required", tool: "eslint" }
	}
};
