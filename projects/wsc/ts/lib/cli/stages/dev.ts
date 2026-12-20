import { cli } from "@app";
import {
	devStageConfigPath,
	wscConfigFileName
} from "@data";
import { globalConfigEntries } from "@helpers";

/**
 * Defaults of the Core builtin stage (dev): its stage file
 * (devStageConfigPath + wscConfigFileName) and its default language.
 */
export const setDevStageDefaults = () => {
	cli.hooks().setBuiltinStageDefaults({
		file: devStageConfigPath + wscConfigFileName,
		options: {
			lang: "en"
		}
	});
}

/**
 * Default (dev) stage: registers the global configuration file and its
 * settings, then writes the missing ones (existing values never modified).
 * Validation happens in the globals hook (Core texts are available there).
 */
export const devStageHook = () => {
	return cli.hooks().onBuiltinStage("default", async ({ runtime, snapshot, tools }) => {

		runtime.app.data.config.globalFile = runtime.stage.file;
		runtime.app.data.config.global = globalConfigEntries(
			snapshot.stages.stages["default"].options,
			snapshot.globals.options
		);

		runtime.app.config.global.check(tools.paths.resolve(runtime.app.data.config.globalFile), runtime.app.data.config.global);
	});
}
