import type { WSCTextKey } from "@types";

/**
 * Severity of a required exclusion when the version control does not apply it.
 *
 * - "error": the workspace is unsafe (e.g. node_modules would reach the remote).
 * - "warning": risky, but may be legitimate (e.g. a .env without secrets).
 *
 * Fixed for now: overridable later from `.ws/wsc.json`.
 */
export type ExclusionSeverity = "error" | "warning";

/**
 * A path name that must not be versioned, whatever the version control.
 * Matched at any depth below the directory the exclusions apply to.
 */
export type ExclusionPattern = {
	/** Single path segment, "*" and "?" wildcards allowed, no slash. */
	name: string;
	/** Matches directories only. */
	directory: boolean;
};

/**
 * An exclusion WSC requires and checks.
 */
export type ExclusionRule = ExclusionPattern & {
	severity: ExclusionSeverity;
	/** Text key explaining why the exclusion is required, shown when it is missing. */
	reason: WSCTextKey;
};

/**
 * A block of exclusions contributed by one part of WSC
 * (WSC itself, a package manager provider, later a language provider...).
 */
export type ExclusionSet = {
	/** Block title, written as a comment by the version control provider. */
	title: string;
	/** Exclusions checked by WSC. */
	required: readonly ExclusionRule[];
	/** Exclusions written on creation only, never checked. */
	recommended: readonly ExclusionPattern[];
};

/**
 * A required exclusion the version control does not apply.
 *
 * - "missing": nothing excludes it.
 * - "reincluded": excluded, then included again (line of the re-inclusion).
 */
export type ExclusionIssue =
	| { rule: ExclusionRule; kind: "missing" }
	| { rule: ExclusionRule; kind: "reincluded"; line: number };

/**
 * Check report of one exclusion file.
 */
export type ExclusionReport = {
	file: string;
	exists: boolean;
	issues: ExclusionIssue[];
};
