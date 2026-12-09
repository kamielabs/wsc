import path from "node:path";
import { cli } from "@app"
import { ConsoleManager, TargetResolution } from "@managers";
import { ConsoleManagerSettings, WSCTarget } from "@types";

const describeTarget = (target: WSCTarget): string => {
	switch (target.target) {
		case "[global]": return "[global]";
		case "[workspace]": return `[workspace] ${target.workspace}`;
		case "[project]": return `[project] ${target.project} (workspace: ${target.workspace ?? "none"})`;
	}
};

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

		// WSC working directory: sandbox path when sandboxed (dev), process cwd otherwise.
		const sandboxed = runtime.stage.options["sandboxed"] === true;
		const sandboxPath = runtime.stage.options["sandboxPath"];

		if (sandboxed && (typeof sandboxPath !== "string" || sandboxPath.trim() === "")) {
			return tools.message.throw("sandboxInvalidPath");
		}

		const sandboxRoot = sandboxed && typeof sandboxPath === "string"
			? path.resolve(tools.paths.resolve(sandboxPath))
			: undefined;

		const cwd = sandboxRoot ?? runtime.bootstrap.cwd;

		runtime.app.data.cwd = cwd;
		runtime.app.data.sandbox = sandboxRoot;
		await tools.console.debug(`WSC working directory: ${cwd} (${sandboxRoot === undefined ? "process cwd" : "sandbox"})`);
		await tools.console.debug(`Target request: ${options.wsc.target}`);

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
			await tools.console.trace(`Target lookup: ${dir}`);
		}

		if (!resolution.ok) {
			const values = { path: resolution.path };
			switch (resolution.code) {
				case "target.path.not.found":
					return tools.message.throw("targetPathNotFound", { values });
				case "target.path.unmanaged":
					return tools.message.throw("targetPathUnmanaged", { values });
				case "target.path.outside.boundary":
					return tools.message.throw("targetPathOutsideSandbox", { values });
				case "target.project.orphan":
					return tools.message.throw("targetProjectOrphan", { values });
			}
		}

		runtime.app.data.target = resolution.target;
		await tools.console.debug(`Target resolved: ${describeTarget(resolution.target)}`);
	})

}
