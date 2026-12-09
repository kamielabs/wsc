import { z } from "zod";
import { PackageManagerNames, VersionControlNames, WorkspaceNamePattern, WSC_WORKSPACE_CONFIG_VERSION } from "@data";
import type { ValidatorSchema } from "@providers/Validator";
import type { WSCWorkspaceConfig } from "@types";

/**
 * `.ws/wsc.json` schema.
 *
 * Strict objects: the file is entirely managed by WSC, any unknown key
 * is an error. Contextual rules (paths inside the workspace root) are
 * checked by WorkspacesManager after validation.
 */
export const WorkspaceConfigSchema: ValidatorSchema<WSCWorkspaceConfig> = z.strictObject({
	version: z.literal(WSC_WORKSPACE_CONFIG_VERSION),
	name: z.string().regex(WorkspaceNamePattern),
	packageManager: z.enum(PackageManagerNames),
	versionControl: z.enum(VersionControlNames),
	paths: z.strictObject({
		projects: z.string()
	})
});
