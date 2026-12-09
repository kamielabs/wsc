import { cli } from "@app"


export const ConfigModule = () => {

	cli.hooks().onModuleAction(
		"config",
		"show",
		async ({ runtime, tools, args }) => {

			const tgt = runtime.app.data.target!.target;

			switch (tgt) {

				case "[global]": {

					await tools.console.trace(tools.i18n.text("configTargetGlobal"));
					const result = runtime.app.config.global.show(
						tools.paths.resolve(runtime.app.data.config.globalFile),
						runtime.app.data.config.global,
						args[0]
					);
					if (!result) {
						return tools.message.throw("globalConfigSettingNotFound", {
							values: { name: args[0]! }
						});
					}

					if (Array.isArray(result)) {
						const rows = result.map((entry) => ({
							Key: entry.name,
							"Environment Variable": entry.env,
							Persisted: String(entry.file ?? ""),
						}));

						await tools.console.info(rows);

						return;

					}
					await tools.console.info(result);

					return;
				}
				default: {
					return tools.message.throw("targetNotSupported", { values: { action: "config show", target: tgt } });
				}


			}
		}
	);

	cli.hooks().onModuleAction(
		"config",
		"set",
		async ({ runtime, tools, args }) => {
			const tgt = runtime.app.data.target!.target;

			switch (tgt) {
				case "[global]": {
					if (args.length != 2) {
						return tools.message.throw("globalConfigSetArgsMissing");
					}
					const setting = args[0]!;
					const value = args[1]!;

					runtime.app.config.global.set(
						tools.paths.resolve(runtime.app.data.config.globalFile),
						runtime.app.data.config.global,
						setting,
						value
					);
					break;;
				}
				default: {
					return tools.message.throw("targetNotSupported", { values: { action: "config set", target: tgt } });
				}

			}
		}
	);
	cli.hooks().onModuleAction(
		"config",
		"reset",
		async ({ runtime, tools }) => {
			const tgt = runtime.app.data.target!.target;

			switch (tgt) {
				case "[global]": {
					runtime.app.config.global.reset(
						tools.paths.resolve(runtime.app.data.config.globalFile),
						runtime.app.data.config.global,
					);
					break;;

				}

				default: {
					return tools.message.throw("targetNotSupported", { values: { action: "config reset", target: tgt } });
				}
			}
		},
	);

}
