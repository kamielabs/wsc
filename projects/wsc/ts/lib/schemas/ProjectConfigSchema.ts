import { z } from "zod";
import { ConceptPathPattern, Ecosystems, Languages, ProjectConceptIds, ProjectFeatures, ProjectNamePattern, WSC_PROJECT_CONFIG_VERSION } from "@data";
import type { ValidatorSchema } from "@providers/Validator";
import type { WSCProjectConfig } from "@types";

/**
 * `.pj/project.json` schema. Complete format with an example: @types WSCProjectConfig.
 *
 * Strict objects: the file is entirely managed by WSC, any unknown key
 * is an error. A feature is listed at most once. Contextual rules
 * (name = directory, language of the ecosystem) are checked by
 * ReferentialManager after validation.
 */
export const ProjectConfigSchema: ValidatorSchema<WSCProjectConfig> = z.strictObject({
	version: z.literal(WSC_PROJECT_CONFIG_VERSION),
	name: z.string().regex(ProjectNamePattern),
	ecosystem: z.enum(Ecosystems),
	language: z.enum(Languages),
	features: z.array(z.enum(ProjectFeatures)).refine((features) => new Set(features).size === features.length),
	concepts: z.partialRecord(z.enum(ProjectConceptIds), z.string().regex(ConceptPathPattern)).optional()
});
