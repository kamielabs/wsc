import { cli } from "@app";
import { globalConfigEntries } from "@helpers";

/**
 * Release stage: same global configuration handling as the dev stage,
 * on the release file (~/.config/wsc/config.env), without sandbox settings.
 */
export const releaseStageHook = () => {
	return cli.hooks().onCustomStage("release", async ({ runtime, snapshot, tools }) => {

		runtime.app.data.config.globalFile = runtime.stage.file;
		runtime.app.data.config.global = globalConfigEntries(
			snapshot.stages.stages["release"].options,
			snapshot.globals.options
		);

		runtime.app.config.global.check(tools.paths.resolve(runtime.app.data.config.globalFile), runtime.app.data.config.global);
	});
}
