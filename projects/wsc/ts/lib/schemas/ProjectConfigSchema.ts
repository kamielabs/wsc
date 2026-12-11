import { z } from "zod";
import { ProjectNamePattern, ProjectTypes, WSC_PROJECT_CONFIG_VERSION } from "@data";
import type { ValidatorSchema } from "@providers/Validator";
import type { WSCProjectConfig } from "@types";

/**
 * `.pj/project.json` schema.
 *
 * Strict object: the file is entirely managed by WSC, any unknown key
 * is an error. Contextual rules (location, unique name in the workspace)
 * are checked by ProjectsManager.
 */
export const ProjectConfigSchema: ValidatorSchema<WSCProjectConfig> = z.strictObject({
	version: z.literal(WSC_PROJECT_CONFIG_VERSION),
	name: z.string().regex(ProjectNamePattern),
	type: z.enum(ProjectTypes)
});
