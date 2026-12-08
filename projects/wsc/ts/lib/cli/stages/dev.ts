import { cli } from "@app";
import { objectEntries } from "@helpers";
import { GlobalConfigEntry } from "@types";

export const devStageHook = () => {
	return cli.hooks().onBuiltinStage("default", async ({ runtime, snapshot, tools }) => {

		runtime.app.data.config.globalFile = runtime.stage.file;

		const opts = snapshot.stages.stages["default"].options;


		for (const [optName, opt] of objectEntries(opts)) {
			const entry = {} as GlobalConfigEntry;
			entry.source = "stage";
			entry.name = optName;
			entry.env = opt.env;
			entry.default = opt.default;

			runtime.app.data.config.global.push(entry);
		}
		const globals = snapshot.globals.options;

		for (const [groupName, group] of objectEntries(globals)) {
			for (const [optName, opt] of objectEntries(group)) {
				const entry = {} as GlobalConfigEntry;
				entry.source = "globals";
				entry.name = optName;
				entry.group = groupName;
				entry.env = opt.env;
				entry.default = opt.default;

				runtime.app.data.config.global.push(entry);
			}
		}
		runtime.app.config.global.check(tools.paths.resolve(runtime.app.data.config.globalFile), runtime.app.data.config.global)
	});
}

