import { cli } from "@app";

export const initModule = () => {
	cli.hooks().onModuleAction("workspaces", "init", async ({ tools, runtime, options }) => {

		if (runtime.app.data.target?.target !== "[global]") {
			return tools.message.throw("workspaceInitInvalidTarget");
		}

		await tools.console.info('Execute Workspace "Init" Action Hook');
		if (options["no-interactive"]) {
			await tools.console.info("No Interactive Requested");
		}

		await tools.console.info(runtime.app.data.config.console);


	});
}
