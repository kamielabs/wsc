import {
	devSandboxPath,
	GlobalConfigEnv,
	releaseStageConfigPath,
	wscConfigFileName
} from "@data";
import { CoreStagesShape } from "@kamie-oss/core";

/**
 * WSC stages, given to CLI.init(): default (dev, sandboxed) and release (stage file in the WSC config directory).
 */
export const WSC_STAGES = {
	default: {
		options: {
			sandboxed: {
				env: GlobalConfigEnv.sandboxed,
				default: true
			},
			sandboxPath: {
				env: GlobalConfigEnv.sandboxPath,
				default: devSandboxPath
			}
		}
	},
	release: {
		file: releaseStageConfigPath + wscConfigFileName,
		options: {
			lang: {
				env: GlobalConfigEnv.lang,
				default: "en"
			}
		}
	}
} as const satisfies CoreStagesShape;
