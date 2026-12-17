import type { RuleSeverity, WSCGap } from "@types";

/**
 * Default severity of a finding, before any override in .ws/rules.json.
 *
 * - missing: from the nature of the resource. A versioned one (config,
 *   source) is lost work or a broken workspace: error. A non versioned one
 *   (local, generated...) comes back without loss: warning.
 * - wrongKind: WSC cannot write over it (a file where a directory is wanted,
 *   or the other way round): error.
 * - contentDiffers: the file is there and valid, only not exactly what WSC
 *   writes (format, key order): warning.
 */
export const FindingSeverities = {
	missing: { versioned: "error", notVersioned: "warning" },
	wrongKind: "error",
	contentDiffers: "warning"
} as const satisfies {
	missing: { versioned: RuleSeverity; notVersioned: RuleSeverity };
} & Record<Exclude<WSCGap, "missing">, RuleSeverity>;
