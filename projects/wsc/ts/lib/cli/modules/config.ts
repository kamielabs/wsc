import { cli } from "@app";
import { flattenConfig, targetWorkspace } from "@helpers";

export const ConfigModule = () => {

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

				case "[workspace]":
				case "[project]": {

					const workspace = targetWorkspace(target);
					if (workspace === undefined) {
						return tools.message.throw("unexpectedTarget");
					}

					const loaded = runtime.app.workspaces.load(workspace);
					if (!loaded.ok) {
						return tools.message.throw(loaded.event, { values: { file: loaded.file, detail: loaded.detail } });
					}

					await tools.console.trace(tools.i18n.text("configTargetWorkspace", { values: { file: loaded.file } }));
					const settings = flattenConfig(loaded.config);

					if (name === undefined) {
						await tools.console.info(settings.map((setting) => ({
							Key: setting.key,
							Value: setting.value
						})), { channel: "default", prefix: false });
						return;
					}

					const setting = settings.find((candidate) => candidate.key === name);
					if (setting === undefined) {
						return tools.message.throw("workspaceConfigSettingNotFound", {
							values: { name, file: loaded.file }
						});
					}

					await tools.console.info({ Key: setting.key, Value: setting.value }, { channel: "default", prefix: false });
					return;
				}
			}
		}
	);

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

					const result = runtime.app.config.global.set(
						tools.paths.resolve(runtime.app.data.config.globalFile),
						runtime.stage.name,
						runtime.app.data.config.global,
						setting,
						value
					);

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
					runtime.app.config.global.reset(
						tools.paths.resolve(runtime.app.data.config.globalFile),
						runtime.app.data.config.global,
					);
					return;
				}
				default: {
					return tools.message.throw("targetNotSupported", { values: { action: "config reset", target: target.target } });
				}
			}
		},
	);

}
