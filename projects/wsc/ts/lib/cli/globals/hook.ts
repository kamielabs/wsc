import { cli } from "@app"
import { ConsoleManager } from "@managers";
import { ConsoleManagerSettings, TargetResolution } from "@types";

export const globalOptionsHook = () => {


	cli.hooks().onGlobals(async ({ runtime, options, tools }) => {

		// Global configuration first: Core already read it, invalid values must stop here.
		const config = runtime.app.config.global.validate(
			tools.paths.resolve(runtime.app.data.config.globalFile),
			runtime.stage.name,
			runtime.bootstrap.envs
		);
		if (!config.ok) {
			return tools.message.throw(config.event, {
				values: { file: config.file, detail: config.detail }
			});
		}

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

		// WSC working directory: sandbox path when sandboxed (dev), process cwd otherwise.
		const sandboxed = runtime.stage.options["sandboxed"] === true;
		const sandboxPath = runtime.stage.options["sandboxPath"];

		if (sandboxed && (typeof sandboxPath !== "string" || sandboxPath.trim() === "")) {
			return tools.message.throw("sandboxInvalidPath");
		}

		const { cwd, sandbox: sandboxRoot } = runtime.app.targets.workingDirectory(
			runtime.bootstrap.cwd,
			sandboxed && typeof sandboxPath === "string" ? tools.paths.resolve(sandboxPath) : undefined
		);

		runtime.app.data.cwd = cwd;
		runtime.app.data.sandbox = sandboxRoot;
		await tools.console.debug(tools.i18n.text(
			sandboxRoot === undefined ? "workingDirectoryProcess" : "workingDirectorySandbox",
			{ values: { path: cwd } }
		));
		await tools.console.debug(tools.i18n.text("targetRequest", { values: { target: options.wsc.target } }));

		let resolution: TargetResolution;

		switch (options.wsc.target) {
			case "[auto]": {
				resolution = runtime.app.targets.detect(cwd, sandboxRoot);
				break;
			}
			case "[global]": {
				resolution = { ok: true, target: runtime.app.targets.global(), checked: [] };
				break;
			}
			default: {
				resolution = runtime.app.targets.force(tools.paths.resolve(options.wsc.target), cwd, sandboxRoot);
				break;
			}
		}

		for (const dir of resolution.checked) {
			await tools.console.trace(tools.i18n.text("targetLookup", { values: { path: dir } }));
		}

		if (!resolution.ok) {
			return tools.message.throw(resolution.event, { values: { path: resolution.path } });
		}

		runtime.app.data.target = resolution.target;
		const target = resolution.target;
		switch (target.target) {
			case "[global]": {
				await tools.console.debug(tools.i18n.text("targetResolvedGlobal"));
				break;
			}
			case "[workspace]": {
				await tools.console.debug(tools.i18n.text("targetResolvedWorkspace", { values: { workspace: target.workspace } }));
				break;
			}
			case "[project]": {
				await tools.console.debug(tools.i18n.text("targetResolvedProject", {
					values: { project: target.project, workspace: target.workspace ?? "none" }
				}));
				break;
			}
		}
	})

}
