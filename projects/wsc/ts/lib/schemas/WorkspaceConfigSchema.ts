import { z } from "zod";
import { WorkspaceFeatures, WorkspaceNamePattern, WSC_WORKSPACE_CONFIG_VERSION } from "@data";
import type { ValidatorSchema } from "@providers/Validator";
import type { WSCWorkspaceConfig } from "@types";

/**
 * `.ws/wsc.json` schema. Complete format with an example: @types WSCWorkspaceConfig.
 *
 * Strict object: the file is entirely managed by WSC, any unknown key
 * is an error. A feature is listed at most once.
 */
export const WorkspaceConfigSchema: ValidatorSchema<WSCWorkspaceConfig> = z.strictObject({
	version: z.literal(WSC_WORKSPACE_CONFIG_VERSION),
	name: z.string().regex(WorkspaceNamePattern),
	features: z.array(z.enum(WorkspaceFeatures)).refine((features) => new Set(features).size === features.length)
});
