import type { VersionControlName } from "@providers/VersionControl";
import type { ExclusionBlockText, ExclusionInspection, ExclusionIssue, ExclusionPattern, ExclusionRule, ExclusionSet, ExclusionSyncResult } from "@types";

/**
 * Version Control Provider
 *
 * Contract between WSC and a version control (git, ...).
 *
 * Version controls differ a lot in scope and features, so the contract is
 * a minimal identity plus optional capabilities: a manager uses a capability
 * only when the provider exposes it, and reports it as unsupported otherwise.
 *
 * Design principles:
 * - Synchronous operations.
 * - No file access: providers render and analyse content, managers do I/O.
 * - Never throws.
 */
export interface VersionControlProvider {

	/**
	 * Version control identifier, persisted in the workspace configuration.
	 */
	readonly name: VersionControlName;

	/**
	 * Exclusion file capability, undefined when the version control has none.
	 */
	readonly ignore: VersionControlIgnoreCapability | undefined;
}

/**
 * Exclusion file capability (e.g. git `.gitignore`).
 *
 * Exclusions are expressed neutrally (ExclusionSet): the provider translates
 * them into its own syntax and checks a file content against them.
 */
export interface VersionControlIgnoreCapability {

	/**
	 * Exclusion file name, applying to the directory holding it.
	 */
	readonly fileName: string;

	/**
	 * Renders a new exclusion file: the WSC block (markers, header, one
	 * section per set), nothing else.
	 */
	render(sets: readonly ExclusionSet[], block: ExclusionBlockText): string;

	/**
	 * Replaces the WSC block of an existing content by the sets.
	 * Lines outside the block are kept as they are.
	 *
	 * Without block (file written before blocks existed): the block is
	 * inserted at the top, and the lines it now holds (same pattern), the
	 * legacy headers and the section titles of the sets are removed from
	 * the rest. Any other line is kept.
	 */
	sync(content: string, sets: readonly ExclusionSet[], block: ExclusionBlockText): ExclusionSyncResult;

	/**
	 * Returns the required exclusions the content does not apply.
	 * Any other line is left alone and never reported.
	 */
	check(content: string, rules: readonly ExclusionRule[]): ExclusionIssue[];

	/**
	 * Inspects the content against patterns: how each pattern is applied,
	 * and every meaningful line, flagged when it excludes one of the patterns.
	 * Same matching rules as check().
	 */
	inspect(content: string, patterns: readonly ExclusionPattern[]): ExclusionInspection;
}
