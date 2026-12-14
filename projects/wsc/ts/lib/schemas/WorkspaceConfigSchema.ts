import { z } from "zod";
import { ExclusionNamePattern, ExclusionOverrideSeverities, ExclusionSeverities, PackageManagerNames, RuleSeverities, VersionControlNames, WorkspaceNamePattern, WSC_WORKSPACE_CONFIG_VERSION } from "@data";
import { isRuleId } from "@helpers";
import type { ValidatorSchema } from "@providers/Validator";
import type { RuleId, WSCWorkspaceConfig } from "@types";

const ExclusionName = z.string().regex(ExclusionNamePattern);

/**
 * `.ws/wsc.json` schema.
 *
 * Strict objects: the file is entirely managed by WSC, any unknown key
 * is an error. Contextual rules (paths inside the workspace root, builtin
 * and exclusion names, rules that exist) are checked by WorkspacesManager
 * after validation.
 */
export const WorkspaceConfigSchema: ValidatorSchema<WSCWorkspaceConfig> = z.strictObject({
	version: z.literal(WSC_WORKSPACE_CONFIG_VERSION),
	name: z.string().regex(WorkspaceNamePattern),
	packageManager: z.enum(PackageManagerNames),
	versionControl: z.enum(VersionControlNames),
	paths: z.strictObject({
		projects: z.string()
	}),
	exclusions: z.strictObject({
		overrides: z.array(z.strictObject({
			name: ExclusionName,
			severity: z.enum(ExclusionOverrideSeverities)
		})).optional(),
		custom: z.array(z.strictObject({
			name: ExclusionName,
			directory: z.boolean(),
			severity: z.enum(ExclusionSeverities)
		})).optional()
	}).optional(),
	rules: z.partialRecord(z.custom<RuleId>(isRuleId), z.enum(RuleSeverities)).optional()
});
