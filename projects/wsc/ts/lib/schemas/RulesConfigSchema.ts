import { z } from "zod";
import { RuleIdPattern, RuleSeverities, WSC_RULES_CONFIG_VERSION } from "@data";
import type { ValidatorSchema } from "@providers/Validator";
import type { WSCRulesConfig } from "@types";

const RuleId = z.string().regex(RuleIdPattern);

/**
 * `.ws/rules.json` and `.pj/rules.json` schema (same shape). Complete format with an example: @types WSCRulesConfig.
 *
 * Strict object: any unknown key is an error. Only the shape of a rule
 * id is checked here: its existence and scope come from the providers.
 * An addition lists each entry at most once.
 */
export const RulesConfigSchema: ValidatorSchema<WSCRulesConfig> = z.strictObject({
	version: z.literal(WSC_RULES_CONFIG_VERSION),
	severities: z.record(RuleId, z.enum(RuleSeverities)).optional(),
	additions: z.record(RuleId, z.array(z.string().min(1)).refine((entries) => new Set(entries).size === entries.length)).optional()
});
