import type { WSCTextKey } from "@types";

/**
 * Severity of a required `.gitignore` rule when git does not apply it.
 *
 * - "error": the workspace is unsafe (e.g. node_modules would reach the remote).
 * - "warning": risky, but may be legitimate (e.g. a .env without secrets).
 *
 * Fixed for now: overridable later from `.ws/wsc.json`.
 */
export type GitignoreSeverity = "error" | "warning";

/**
 * A rule WSC requires in a `.gitignore` file.
 */
export type GitignoreRule = {
	/** Pattern as written in the file (single path segment, no slash inside). */
	pattern: string;
	severity: GitignoreSeverity;
	/** Text key explaining why the rule is required, shown when it is missing. */
	reason: WSCTextKey;
};

/**
 * A block of `.gitignore` rules contributed by one part of WSC
 * (WSC itself, a package manager provider, later a language provider...).
 */
export type GitignoreSection = {
	/** Section title, written as a comment. */
	title: string;
	/** Rules checked by WSC. */
	required: readonly GitignoreRule[];
	/** Rules written on creation only, never checked. */
	recommended: readonly string[];
};

/**
 * A required rule git does not apply.
 *
 * - "missing": no line ignores the pattern.
 * - "negated": ignored, then re-included by a `!` line.
 */
export type GitignoreIssue =
	| { rule: GitignoreRule; kind: "missing" }
	| { rule: GitignoreRule; kind: "negated"; line: number };

/**
 * Check report of one `.gitignore` file.
 */
export type GitignoreReport = {
	file: string;
	exists: boolean;
	issues: GitignoreIssue[];
};

/**
 * Parsed meaningful line of a `.gitignore` file (blank lines and comments skipped).
 */
export type GitignoreLine = {
	/** 1-based line number in the file. */
	number: number;
	/** Line starts with "!" (re-includes). */
	negated: boolean;
	/** Normalized pattern. */
	pattern: string;
};
