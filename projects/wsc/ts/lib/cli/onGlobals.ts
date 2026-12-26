import { cli } from "@app"
import { ReferentialHelpers } from "@helpers";
import { ConsoleSettings, LoggerSettings, TargetResolution, WSCRuleOverrides, WSCSandboxRequest } from "@types";

export const globalOptionsHook = () => {


	cli.hooks().onGlobals(async ({ runtime, options, tools }) => {

		// Logger first: everything below, config errors included, is logged.
		// Earlier events (stage, parsing) are replayed: those not yet dispatched on "log".
		// init: the logger is usable from here on (resolved global options, file resolved).
		const logSettings: LoggerSettings = {
			...options.log,
			file: tools.paths.resolve(options.log.file)
		};

		const writeLog = runtime.app.logger.init(logSettings);
		if (logSettings.enabled) {
			runtime.app.logger.onWriteFailed(async (failure) => {
				await tools.message.warn("loggerWriteFailed", {
					values: { file: failure.file, detail: failure.detail }
				});
			});
			await tools.outputs.set(writeLog, {
				channel: "log",
				scope: logSettings.scope,
				level: logSettings.level,
				replayPastEvents: "missing"
			});
		}

		// Global configuration: Core already read it, WSC validates the raw file strictly.
		const config = runtime.app.config.global.validate(
			tools.paths.resolve(runtime.app.data.config.globalFile),
			runtime.stage.name,
			runtime.bootstrap.envs
		);
		// Invalid: kept, not thrown here. The before-action guard stops every
		// action but the recovery ones (config reset, help, version).
		runtime.app.data.config.invalid = config.ok ? undefined : config;

		// Console: init with the resolved global options (closed value sets
		// checked by Core: level and displayMode are already typed).
		// The console is usable from here on.
		const consoleSettings: ConsoleSettings = { ...options.console };

		runtime.app.data.yes = options.wsc.yes;
		const print = runtime.app.console.init(consoleSettings);
		await tools.outputs.set(print, {
			channel: "default",
			scope: "app",
			level: consoleSettings.level
		});

		// WSC working directory: the stage options become a sandbox request,
		// TargetManager holds the whole rule (process cwd or sandbox path).
		const sandboxPath = runtime.stage.options["sandboxPath"];
		const sandbox: WSCSandboxRequest = runtime.stage.options["sandboxed"] === true
			? { enabled: true, path: typeof sandboxPath === "string" ? sandboxPath : "" }
			: { enabled: false };

		const workingDirectory = runtime.app.targets.workingDirectory(runtime.bootstrap.cwd, sandbox);

		if (!workingDirectory.ok) {
			return workingDirectory.event === "sandboxInvalidPath"
				? tools.message.throw(workingDirectory.event)
				: tools.message.throw(workingDirectory.event, { values: { path: workingDirectory.path } });
		}

		const cwd = workingDirectory.cwd;
		runtime.app.data.cwd = cwd;
		await tools.console.debug(tools.i18n.text(
			workingDirectory.sandboxed ? "workingDirectorySandbox" : "workingDirectoryProcess",
			{ values: { path: cwd } }
		));
		await tools.console.trace(tools.i18n.text("targetRequest", { values: { target: options.wsc.target } }));

		let resolution: TargetResolution;
		const projectName = options.wsc.project;
		runtime.app.data.targetRequest = { target: options.wsc.target, project: projectName };

		if (projectName !== "" && options.wsc.target !== "[auto]") {
			return tools.message.throw("targetConflict", { values: { target: options.wsc.target } });
		}

		switch (options.wsc.target) {
			case "[auto]": {
				resolution = projectName === ""
					? runtime.app.targets.detect(cwd)
					: runtime.app.targets.enclosingWorkspace(cwd);
				break;
			}
			case "[workspace]": {
				resolution = runtime.app.targets.enclosingWorkspace(cwd);
				break;
			}
			case "[global]": {
				resolution = { ok: true, target: runtime.app.targets.global(), checked: [] };
				break;
			}
			default: {
				resolution = runtime.app.targets.force(tools.paths.resolve(options.wsc.target), cwd);
				break;
			}
		}

		for (const dir of resolution.checked) {
			await tools.console.trace(tools.i18n.text("targetLookup", { values: { path: dir } }));
		}

		if (!resolution.ok) {
			return tools.message.throw(resolution.event, { values: { path: resolution.path } });
		}

		// -p <name>: project of the enclosing workspace, projects/<name>.
		if (projectName !== "" && resolution.target.target === "[workspace]") {
			resolution = runtime.app.targets.project(resolution.target.workspace, projectName);
			for (const dir of resolution.checked) {
				await tools.console.trace(tools.i18n.text("targetLookup", { values: { path: dir } }));
			}
			if (!resolution.ok) {
				return tools.message.throw(resolution.event, { values: { path: resolution.path } });
			}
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

		// Referential: read once, for a workspace or project target.
		// Invalid: kept, not thrown here. The before-action guard stops every
		// action but help and version.
		const workspace = target.target === "[global]" ? undefined : target.workspace;
		if (workspace === undefined) {
			return;
		}

		const read = runtime.app.referential.read(workspace);
		if (!read.ok) {
			runtime.app.data.referentialInvalid = read;
			return;
		}

		const referential = read.referential;
		runtime.app.data.referential = referential;
		const none = tools.i18n.text("referentialNone");
		const list = (items: readonly string[]) => items.length === 0 ? none : items.join(", ");
		const traceRules = async (rules: WSCRuleOverrides) => {
			if (!rules.found) return; // already traced: absent, counts as empty
			await tools.console.trace(tools.i18n.text("referentialRules", {
				values: {
					file: rules.file,
					severities: String(Object.values(rules.severities).flatMap((checks) => Object.keys(checks)).length)
				}
			}));
		};

		// trace: each file the read went through, found or absent (counts as empty)
		for (const file of referential.files) {
			await tools.console.trace(tools.i18n.text(file.found ? "referentialFileRead" : "referentialFileAbsentEmpty", {
				values: { file: file.file, entry: file.entry }
			}));
		}

		// debug: the workspace read (decision: this is the referential of the run), each project kept
		await tools.console.debug(tools.i18n.text("referentialRead", {
			values: {
				name: referential.workspace.config.name,
				file: referential.workspace.file,
				features: list(referential.workspace.config.features),
				count: String(referential.projects.length),
				projectsDir: referential.projectsDir
			}
		}));
		await traceRules(referential.workspace.rules);

		for (const project of referential.projects) {
			await tools.console.debug(tools.i18n.text("referentialProject", {
				values: {
					name: project.name,
					file: project.file,
					ecosystem: project.config.ecosystem,
					language: project.config.language,
					features: list(project.config.features)
				}
			}));
			// trace: intermediate values, each concept and where its value comes from
			for (const part of project.parts) {
				for (const [concept, value] of Object.entries(part.concepts)) {
					await tools.console.trace(value.source === "language"
						? tools.i18n.text("referentialConceptLanguage", {
							values: { concept, project: project.name, value: value.value, language: part.language }
						})
						: tools.i18n.text("referentialConceptProject", {
							values: { concept, project: project.name, value: value.value, file: project.file }
						}));
				}
			}
			await traceRules(project.rules);
		}

		for (const dir of referential.unmanaged) {
			await tools.console.debug(tools.i18n.text("referentialUnmanaged", {
				values: { path: dir, marker: ReferentialHelpers.markers().project }
			}));
		}
	})

}
