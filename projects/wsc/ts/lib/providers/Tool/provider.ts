import type { ExclusionSet, ProjectType, ToolLayout, ToolName, ToolSetup } from "@types";

/**
 * Tool Provider
 *
 * Contract between WSC and a tool filling a capability (eslint, ...).
 * WSC never starts a tool: it writes and runs package scripts through the
 * package manager. A tool provider only DECLARES what its capability needs.
 *
 * Responsibilities:
 * - Give the command of the package script running the tool on a project,
 *   if its capability runs through one.
 * - Declare what the tool needs: configuration files at the workspace root
 *   and in each project, dev dependencies at the workspace root.
 *
 * Design principles:
 * - Pure declarations: no file access, no process.
 * - What the tool fills and for which languages is data (@data ToolSpecs),
 *   checked against the language referentials at type level.
 */
export interface ToolProvider {

	/**
	 * Tool identifier, as named by the language referentials.
	 */
	readonly name: ToolName;

	/**
	 * Command of the package script running this tool on a project of
	 * `language`, as a developer would write it in package.json.
	 * `undefined`: the tool runs through no package script (capability exec).
	 */
	scriptCommand(language: ProjectType): string | undefined;

	/**
	 * What the tool needs for projects of `language`.
	 *
	 * @param layout - Projects directory and the way back from a project to the root.
	 */
	setup(language: ProjectType, layout: ToolLayout): ToolSetup;

	/**
	 * Version control exclusions the tool needs at the workspace root for
	 * projects of `language` (e.g. its build output), undefined when none.
	 * Applied through the workspace exclusions (VersionControlManager).
	 */
	exclusions(language: ProjectType): ExclusionSet | undefined;
}
