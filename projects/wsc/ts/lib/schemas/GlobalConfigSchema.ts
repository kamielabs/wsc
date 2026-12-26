import { z } from "zod";
import { ConsoleDisplayModes, ConsoleLevels, GlobalConfigBooleanValues, GlobalConfigEnv, GlobalConfigLangPattern, GlobalConfigPositiveIntegerPattern, LogLevels, LogScopes } from "@data";
import type { GlobalConfigStageName, GlobalConfigStageSchemas } from "@types";

/**
 * Global configuration (config.env) schemas, one pair per stage.
 *
 * Values are validated as raw file text, before any Core conversion.
 * The file is entirely managed by WSC: strict objects, every managed
 * variable is required (the stage hook writes the missing ones first).
 *
 * The sandbox variables only exist in the default (dev) stage: in a
 * release config file they are unknown variables, hence errors.
 */

const ConfigBoolean = z.enum(GlobalConfigBooleanValues);

const LangShape = {
	[GlobalConfigEnv.lang]: z.string().regex(GlobalConfigLangPattern)
};

const SandboxShape = {
	[GlobalConfigEnv.sandboxed]: ConfigBoolean,
	[GlobalConfigEnv.sandboxPath]: z.string().min(1)
};

const GlobalsShape = {
	[GlobalConfigEnv.target]: z.string().min(1),
	[GlobalConfigEnv.project]: z.string(),
	[GlobalConfigEnv.yes]: ConfigBoolean,
	[GlobalConfigEnv.consoleLevel]: z.enum(ConsoleLevels),
	[GlobalConfigEnv.consoleQuiet]: ConfigBoolean,
	[GlobalConfigEnv.consoleShowLevel]: ConfigBoolean,
	[GlobalConfigEnv.consoleShowTimestamp]: ConfigBoolean,
	[GlobalConfigEnv.consoleShowPhase]: ConfigBoolean,
	[GlobalConfigEnv.consoleDisplayMode]: z.enum(ConsoleDisplayModes),
	[GlobalConfigEnv.consoleColors]: ConfigBoolean,
	[GlobalConfigEnv.consoleMaxWidth]: z.string().regex(GlobalConfigPositiveIntegerPattern),
	[GlobalConfigEnv.logEnabled]: ConfigBoolean,
	[GlobalConfigEnv.logLevel]: z.enum(LogLevels),
	[GlobalConfigEnv.logScope]: z.enum(LogScopes),
	[GlobalConfigEnv.logFile]: z.string().min(1),
	[GlobalConfigEnv.logColors]: ConfigBoolean,
	[GlobalConfigEnv.logShowTimestamp]: ConfigBoolean,
	[GlobalConfigEnv.logShowLevel]: ConfigBoolean,
	[GlobalConfigEnv.logShowScope]: ConfigBoolean,
	[GlobalConfigEnv.logShowPhase]: ConfigBoolean
};

const DefaultStageShape = { ...LangShape, ...SandboxShape, ...GlobalsShape };
const ReleaseStageShape = { ...LangShape, ...GlobalsShape };

export const GlobalConfigSchemas: Record<GlobalConfigStageName, GlobalConfigStageSchemas> = {
	default: {
		file: z.strictObject(DefaultStageShape),
		env: z.strictObject(DefaultStageShape).partial()
	},
	release: {
		file: z.strictObject(ReleaseStageShape),
		env: z.strictObject(ReleaseStageShape).partial()
	}
};
