import { cli } from "@app";
import { confirmChange } from "@helpers";

export const ConfigResetAction = () => {

	/**
	 * wsc config reset
	 */
	cli.hooks().onModuleAction(
		"config",
		"reset",
		async ({ runtime, tools }) => {

			const target = runtime.app.data.target;
			if (target === undefined) {
				return tools.message.throw("unexpectedTarget");
			}

			switch (target.target) {
				case "[global]": {
					const file = tools.paths.resolve(runtime.app.data.config.globalFile);

					const confirmation = await confirmChange(runtime.app, tools.i18n.text("confirmGlobalConfigReset", { values: { file } }));
					if (!confirmation.ok) {
						return tools.message.throw(confirmation.event);
					}
					await tools.console.debug(tools.i18n.text(confirmation.by === "yes" ? "confirmedByYes" : "confirmedByUser"));

					const reset = runtime.app.config.global.reset(file, runtime.app.data.config.global);
					if (reset.backup !== undefined) {
						await tools.message.info("globalConfigResetBackup", { values: { file: reset.backup } });
					}
					await tools.message.info("globalConfigResetDone", { values: { file: reset.file } });
					return;
				}
				default: {
					return tools.message.throw("targetNotSupported", { values: { action: "config reset", target: target.target } });
				}
			}
		},
	);
}
