import { cli } from "@app";

export const ConfigShowAction = () => {

	/**
	 * wsc config show [setting]
	 */
	cli.hooks().onModuleAction(
		"config",
		"show",
		async ({ runtime, tools, args }) => {

			const target = runtime.app.data.target;
			if (target === undefined) {
				return tools.message.throw("unexpectedTarget");
			}

			const name = args[0];

			switch (target.target) {

				case "[global]": {

					await tools.console.trace(tools.i18n.text("configTargetGlobal"));
					const file = tools.paths.resolve(runtime.app.data.config.globalFile);
					const entries = runtime.app.data.config.global;

					if (name === undefined) {
						const rows = runtime.app.config.global.show(file, entries);
						if (!Array.isArray(rows)) return;

						await tools.console.info(rows.map((entry) => ({
							Key: entry.key,
							"Environment Variable": entry.env,
							Persisted: String(entry.file ?? ""),
						})), { channel: "default", prefix: false });
						return;
					}

					const entry = runtime.app.config.global.show(file, entries, name);
					if (entry === undefined || Array.isArray(entry)) {
						return tools.message.throw("globalConfigSettingNotFound", {
							values: { name }
						});
					}

					await tools.console.info(entry, { channel: "default", prefix: false });
					return;
				}

				default: {
					return tools.message.throw("targetNotSupported", { values: { action: "config show", target: target.target } });
				}
			}
		}
	);
}
