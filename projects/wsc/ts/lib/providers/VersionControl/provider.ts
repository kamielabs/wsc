import type { VersionControlName } from "@providers/VersionControl";
import type { ExclusionIssue, ExclusionRule, ExclusionSet } from "@types";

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
	 * Renders a new exclusion file: header comment, then one block per set.
	 */
	render(sets: readonly ExclusionSet[], header: string): string;

	/**
	 * Returns the required exclusions the content does not apply.
	 * Any other line is left alone and never reported.
	 */
	check(content: string, rules: readonly ExclusionRule[]): ExclusionIssue[];
}
