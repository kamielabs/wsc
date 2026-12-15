import type { Nature, RuleSeverity } from "@types";

/**
 * Natures of a workspace entry (a path), and what they decide:
 * - versioned: whether the version control keeps it,
 * - missingExclusion: default severity when a non versioned entry is not
 *   excluded, or when an exclusion covers a versioned one.
 */
export const Natures = {
	secret: { versioned: false, missingExclusion: "error" },
	dependencies: { versioned: false, missingExclusion: "error" },
	generated: { versioned: false, missingExclusion: "warning" },
	noise: { versioned: false, missingExclusion: "warning" },
	local: { versioned: false, missingExclusion: "warning" },
	source: { versioned: true, missingExclusion: "error" },
	config: { versioned: true, missingExclusion: "error" }
} as const satisfies Record<Nature, { versioned: boolean; missingExclusion: RuleSeverity }>;
