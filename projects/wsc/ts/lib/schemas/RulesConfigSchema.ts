import { z } from "zod";
import { RuleSeverities, WSC_RULES_CONFIG_VERSION } from "@data";
import type { ValidatorSchema } from "@providers/Validator";
import type { WSCRulesConfig } from "@types";

/**
 * `.ws/rules.json` and `.pj/rules.json` as a TypeScript value (same shape).
 * Complete format with an example: @types WSCRulesConfig.
 *
 * NOT the rules: every rule of these files (version, known rules and
 * overridable checks, severities, unknown keys) is an entry of @data BaseReferential,
 * checked first by the referential phase. This schema only turns the checked
 * JSON into its type; after those entries passed, it cannot fail.
 */
export const RulesConfigSchema: ValidatorSchema<WSCRulesConfig> = z.strictObject({
	version: z.literal(WSC_RULES_CONFIG_VERSION),
	severities: z.record(z.string(), z.record(z.string(), z.enum(RuleSeverities))).optional()
});
