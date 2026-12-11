import type { ProjectTypes, WSC_PROJECT_CONFIG_VERSION } from "@data";

/**
 * Project type: the single language of a project.
 */
export type ProjectType = typeof ProjectTypes[number];

/**
 * Project configuration stored in `.pj/project.json`.
 */
export type WSCProjectConfig = {
	version: typeof WSC_PROJECT_CONFIG_VERSION;
	/** WSC name of the project, unique in its workspace (independent of package.json). */
	name: string;
	type: ProjectType;
};
