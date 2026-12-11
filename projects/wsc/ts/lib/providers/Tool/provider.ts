import type { ProjectType, ToolName, ToolSetup } from "@types";

/**
 * Tool Provider
 *
 * Contract between WSC and a tool filling a capability (eslint, ...).
 * WSC never starts a tool: it writes and runs package scripts through the
 * package manager. A tool provider only DECLARES what its capability needs.
 *
 * Responsibilities:
 * - Give the command of the package script running the tool on a project.
 * - Declare what the tool needs at the workspace root (configuration file,
 *   dev dependencies).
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
	 */
	scriptCommand(language: ProjectType): string;

	/**
	 * What the tool needs at the workspace root for projects of `language`.
	 *
	 * @param projectsPath - Projects directory, relative to the workspace root.
	 */
	setup(language: ProjectType, projectsPath: string): ToolSetup;
}
