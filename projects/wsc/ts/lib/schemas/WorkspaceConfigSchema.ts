import { z } from "zod";
import { WorkspaceFeatures, WSC_WORKSPACE_CONFIG_VERSION } from "@data";
import type { ValidatorSchema } from "@providers/Validator";
import type { WSCWorkspaceConfig } from "@types";

/**
 * `.ws/wsc.json` as a TypeScript value. Complete format with an example: @types WSCWorkspaceConfig.
 *
 * NOT the rules: every rule of this file (version, name pattern and = directory,
 * features known and unique, unknown keys) is an entry of @data BaseReferential,
 * checked first by the referential phase. This schema only turns the checked
 * JSON into its type; after those entries passed, it cannot fail.
 */
export const WorkspaceConfigSchema: ValidatorSchema<WSCWorkspaceConfig> = z.strictObject({
	version: z.literal(WSC_WORKSPACE_CONFIG_VERSION),
	name: z.string(),
	features: z.array(z.enum(WorkspaceFeatures))
});
