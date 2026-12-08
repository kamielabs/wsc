import { cli } from "@app";

export const initModule = () => {
	cli.hooks().onModuleAction("workspaces", "init", async ({ tools, runtime, options }) => {

		const cls = runtime.app.console;

		if (runtime.app.data.target?.target !== "[global]") {
			return tools.message.throw("workspaceInitInvalidTarget");
		}

		cls.print('Execute Workspace "Init" Action Hook')
		if (options["no-interactive"]) {
			cls.print("No Interactive Requested")
		}

		cls.print(runtime.app.data.config.console);


	});
}
