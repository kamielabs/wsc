import { cli } from "@app"


export const ConfigModule = () => {

	cli.hooks().onModuleAction(
		"config",
		"show",
		async ({ runtime, tools, args }) => {

			const tgt = runtime.app.data.target!.target;
			const console = runtime.app.console;

			switch (tgt) {

				case "[global]": {

					console.trace("Target: Global Config")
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

						console.table(rows);

						return;

					}
					console.properties(result);
					// console.print(`Key         : ${result.name}`);
					// console.print(`Environment : ${result.env}`);
					// console.print(`Persisted   : ${result.file ?? ""}`);
					// console.print(`Default     : ${String(result.default)}`);

					return;
				}
				default: {
					return tools.message.throw("unexpectedTarget");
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
					return tools.message.throw("unexpectedTarget");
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
					return tools.message.throw("unexpectedTarget");
				}
			}
		},
	);

}
