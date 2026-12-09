import { cli } from "@app"
import { ConsoleManager } from "@managers";
import { ConsoleManagerSettings } from "@types";

export const globalOptionsHook = () => {


	cli.hooks().onGlobals(async ({ runtime, options, tools }) => {

		const { level, displayMode } = options.console;

		if (!ConsoleManager.isLevel(level)) {
			return tools.message.throw("consoleInvalidSetting", {
				values: { name: "level", value: level }
			});
		}

		if (!ConsoleManager.isDisplayMode(displayMode)) {
			return tools.message.throw("consoleInvalidSetting", {
				values: { name: "displayMode", value: displayMode }
			});
		}

		const consoleSettings: Required<ConsoleManagerSettings> = {
			...options.console,
			level,
			displayMode
		};

		runtime.app.data.config.console = consoleSettings;
		runtime.app.console.updateSettings(consoleSettings);
		await tools.outputs.set(runtime.app.console.print, {
			channel: "default",
			scope: "app",
			level
		});

		switch (options.wsc.target) {
			case "[auto]": {
				runtime.app.data.target = runtime.app.targets.get(runtime.bootstrap.cwd, false, true);
				break;
			}
			case "[global]": {
				runtime.app.data.target = runtime.app.targets.get(runtime.bootstrap.cwd, true, false);
				break;
			}
			default: {
				runtime.app.data.target = runtime.app.targets.get(runtime.bootstrap.cwd, false, false, tools.paths.resolve(options.wsc.target));
				break;
			}

		}
	})

}
