import { cli } from "@app";
import { confirmChange } from "@helpers";

export const ConfigSetAction = () => {

	/**
	 * wsc config set <key> <value>
	 */
	cli.hooks().onModuleAction(
		"config",
		"set",
		async ({ runtime, tools, args }) => {

			const target = runtime.app.data.target;
			if (target === undefined) {
				return tools.message.throw("unexpectedTarget");
			}

			switch (target.target) {
				case "[global]": {
					const [setting, value] = args;
					if (args.length !== 2 || setting === undefined || value === undefined) {
						return tools.message.throw("globalConfigSetArgsMissing");
					}

					const file = tools.paths.resolve(runtime.app.data.config.globalFile);
					const entries = runtime.app.data.config.global;

					// Validate first (nothing written), confirm, then write.
					const plan = runtime.app.config.global.set(file, runtime.stage.name, entries, setting, value, true);
					if (!plan.ok) {
						return tools.message.throw(plan.event, {
							values: "file" in plan
								? { name: plan.name, value: plan.value, file: plan.file, detail: plan.detail }
								: { name: plan.name, value: plan.value }
						});
					}

					const confirmation = await confirmChange(runtime.app, tools.i18n.text("confirmGlobalConfigSet", {
						values: { name: plan.name, env: plan.env, value: plan.value, file: plan.file }
					}));
					if (!confirmation.ok) {
						return tools.message.throw(confirmation.event);
					}
					await tools.console.debug(tools.i18n.text(confirmation.by === "yes" ? "confirmedByYes" : "confirmedByUser"));

					const result = runtime.app.config.global.set(file, runtime.stage.name, entries, setting, value, false);
					if (!result.ok) {
						return tools.message.throw(result.event, {
							values: "file" in result
								? { name: result.name, value: result.value, file: result.file, detail: result.detail }
								: { name: result.name, value: result.value }
						});
					}

					await tools.message.info(result.event, {
						values: { name: result.name, env: result.env, value: result.value, file: result.file }
					});
					return;
				}
				default: {
					return tools.message.throw("targetNotSupported", { values: { action: "config set", target: target.target } });
				}
			}
		}
	);
}
