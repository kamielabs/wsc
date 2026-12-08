import { cli } from "@app"
import { ConsoleManagerSettings } from "@types";

export const globalOptionsHook = () => {


	cli.hooks().onGlobals(({ runtime, options, tools }) => {

		runtime.app.data.config.console = options.console as Required<ConsoleManagerSettings>;
		runtime.app.console.updateSettings(runtime.app.data.config.console);
		tools.events.addListener(runtime.app.console.printEvent.bind(runtime.app.console), {
			channel: "default",
			scope: "app",
			level: runtime.app.data.config.console.level
		})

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
