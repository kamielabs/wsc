import type { WSCTextKey } from "@types";

/**
 * Severity of a required exclusion when the version control does not apply it.
 *
 * - "error": the workspace is unsafe (e.g. node_modules would reach the remote).
 * - "warning": risky, but may be legitimate (e.g. a .env without secrets).
 *
 * Builtin severities are overridable from `.ws/wsc.json` (exclusions.overrides).
 */
export type ExclusionSeverity = "error" | "warning";

/**
 * Severity a workspace can give to a builtin exclusion: "off" stops checking it.
 */
export type ExclusionOverrideSeverity = ExclusionSeverity | "off";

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

/**
 * `.ws/wsc.json` exclusions.overrides entry: new severity of a builtin root exclusion.
 */
export type ExclusionOverride = {
	name: string;
	severity: ExclusionOverrideSeverity;
};

/**
 * `.ws/wsc.json` exclusions.custom entry: exclusion required by the workspace itself.
 */
export type ExclusionCustom = ExclusionPattern & {
	severity: ExclusionSeverity;
};

/**
 * `.ws/wsc.json` exclusions section.
 */
export type WorkspaceExclusionsConfig = {
	overrides?: ExclusionOverride[] | undefined;
	custom?: ExclusionCustom[] | undefined;
};

/**
 * How WSC knows an exclusion.
 *
 * - "managed": required by WSC, a provider or the workspace, with a severity, checked.
 * - "recommended": written by WSC in its blocks, no severity, never checked.
 * - "unmanaged": any other line of the exclusion file, never touched by WSC.
 */
export type ExclusionCategory = "managed" | "recommended" | "unmanaged";

/**
 * Where a managed exclusion comes from.
 *
 * - "builtin": WSC or a provider, unchanged.
 * - "override": builtin with a severity set by the workspace.
 * - "custom": declared by the workspace.
 */
export type ExclusionSource = "builtin" | "override" | "custom";

/**
 * State of an exclusion in its exclusion file ("off": managed, not checked).
 */
export type ExclusionStatus = "ok" | "missing" | "reincluded" | "off";

/**
 * How an exclusion file applies one pattern (lines are 1-based).
 *
 * - "ok": excluded, `line` is the line that excludes it.
 * - "missing": nothing excludes it.
 * - "reincluded": excluded, then included again at `line`.
 */
export type ExclusionCoverage =
	| { state: "ok"; line: number }
	| { state: "missing" }
	| { state: "reincluded"; line: number };

/**
 * One meaningful line of an exclusion file (not blank, not a comment).
 */
export type ExclusionFileLine = {
	line: number;
	/** Line as written (trailing spaces removed). */
	text: string;
	/** The line excludes exactly one of the inspected patterns. */
	known: boolean;
};

/**
 * Inspection of an exclusion file content against patterns.
 */
export type ExclusionInspection = {
	/** Same order as the inspected patterns. */
	coverage: ExclusionCoverage[];
	lines: ExclusionFileLine[];
};

/**
 * One line of `exclusions list`.
 */
export type ExclusionListEntry = {
	/** Exclusion file, relative to the workspace root. */
	file: string;
	category: ExclusionCategory;
	/** Pattern name, or the raw line for unmanaged entries. */
	name: string;
	directory: boolean;
	/** Managed only. */
	severity: ExclusionOverrideSeverity | undefined;
	/** Managed only. */
	source: ExclusionSource | undefined;
	/** Title of the contributing set (WSC, pnpm, workspace...), undefined for unmanaged. */
	origin: string | undefined;
	/** Undefined for unmanaged entries. */
	status: ExclusionStatus | undefined;
	/** Line excluding (or re-including) the pattern, or the unmanaged line itself. */
	line: number | undefined;
};

/**
 * Texts of the block WSC manages inside an exclusion file
 * (file content: English, never translated).
 */
export type ExclusionBlockText = {
	/** Marker label, identifies the block. */
	label: string;
	/** Explanation written at the top of the block. */
	header: string;
	/** Headers written by older WSC versions (before blocks), removed on migration. */
	legacyHeaders: readonly string[];
};

/**
 * Result of a block synchronization: the file is written only when ok.
 *
 * - added/removed: patterns entering/leaving the WSC block, as written.
 * - "markers.invalid": unbalanced, duplicated or misordered markers (1-based line).
 */
export type ExclusionSyncResult =
	| { ok: true; content: string; added: string[]; removed: string[] }
	| { ok: false; reason: "markers.invalid"; line: number };

/**
 * Synchronization report of one exclusion file.
 */
export type ExclusionSyncReport =
	| { ok: true; file: string; created: boolean; changed: boolean; added: string[]; removed: string[] }
	| { ok: false; file: string; line: number };
