import { z } from "zod";
import { Ecosystems, Languages, ProjectConceptIds, ProjectFeatures, WSC_PROJECT_CONFIG_VERSION } from "@data";
import type { ValidatorSchema } from "@providers/Validator";
import type { WSCProjectConfig } from "@types";

/**
 * `.pj/project.json` as a TypeScript value. Complete format with an example: @types WSCProjectConfig.
 *
 * NOT the rules: every rule of this file (version, name pattern and = directory,
 * ecosystem, language of the ecosystem, features, concepts, unknown keys) is an
 * entry of @data BaseReferential, checked first by the referential phase. This
 * schema only turns the checked JSON into its type; after those entries passed,
 * it cannot fail.
 */
export const ProjectConfigSchema: ValidatorSchema<WSCProjectConfig> = z.strictObject({
	version: z.literal(WSC_PROJECT_CONFIG_VERSION),
	name: z.string(),
	ecosystem: z.enum(Ecosystems),
	language: z.enum(Languages),
	features: z.array(z.enum(ProjectFeatures)),
	concepts: z.partialRecord(z.enum(ProjectConceptIds), z.string()).optional()
});
