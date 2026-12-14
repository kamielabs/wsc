import { cli } from "@app";
import { ProjectTypes } from "@data";
import { canPrompt, confirmChange, findingSeverity, findingText, projectsCheckItems, projectStateText, targetWorkspace, toolchainCheckIssueText } from "@helpers";
import type { TCProject, TextRef } from "@types";

export const ProjectsModule = () => {

	cli.hooks().onModuleAction("projects", "init", async ({ tools, runtime, args, options }) => {

		const target = runtime.app.data.target;

		// A project is created from its workspace (not from a project, not outside).
		if (target?.target !== "[workspace]") {
			return tools.message.throw("targetNotSupported", {
				values: { action: "projects init", target: target?.target ?? "[unknown]" }
			});
		}

		// Action flags go before the arguments: a late flag reaches us as an argument.
		if (args.length > 1 || args.some((arg) => arg.startsWith("-"))) {
			return tools.message.throw("projectArgsInvalid", { values: { usage: "wsc projects init [--type=<type>] [--dry-run] <name>" } });
		}

		// Value options are parsed as text: anything else is a contract violation.
		if (options.type !== undefined && typeof options.type !== "string") {
			return tools.message.throw("optionInvalidValue", { values: { option: "type" } });
		}

		const loaded = runtime.app.workspaces.load(target.workspace);
		if (!loaded.ok) {
			return tools.message.throw(loaded.event, { values: { file: loaded.file, detail: loaded.detail } });
		}

		// Missing values: asked in an interactive terminal, defaults otherwise.
		// The name has no default: required as argument when nobody can be asked.
		const interactive = canPrompt(runtime.app);
		const [nameArg] = args;
		const defaultType = ProjectTypes[0];

		let name = nameArg;
		if (name === undefined) {
			if (!interactive) return tools.message.throw("projectInitNameRequired");
			name = await runtime.app.prompt.ask(tools.i18n.text("projectInitAskName"));
		}

		const type = typeof options.type === "string"
			? options.type
			: interactive
				? await runtime.app.prompt.choose(tools.i18n.text("projectInitAskType", {
					values: { choices: ProjectTypes.join(", "), default: defaultType }
				}), ProjectTypes, defaultType)
				: defaultType;

		const dryRun = options["dry-run"] === true;
		const request = { name, type };

		await tools.console.debug(tools.i18n.text("projectInitRequest", {
			values: { name, type, workspace: loaded.root }
		}));

		// Validate first (nothing created), confirm, then create.
		const plan = runtime.app.projects.init(loaded.root, loaded.config, { ...request, fields: {}, scripts: {}, files: [], dryRun: true });
		if (!plan.ok) {
			return tools.message.throw(plan.event, { values: { value: plan.value } });
		}

		// Toolchain of the type: what the workspace root misses (config files, dev dependencies).
		const setup = runtime.app.toolchain.setupPlan(loaded.root, loaded.config, plan.config.type);
		if (!setup.ok) {
			return tools.message.throw("toolchainSetupFailed", { values: { file: setup.file } });
		}
		// Starting files of the project (tool configurations, starting sources).
		const files = runtime.app.toolchain.projectFiles(loaded.root, loaded.config, plan.config.type);

		// Version control exclusions of the type's tools (e.g. dist/): the same
		// synchronization as `wsc vcs exclusions sync`, planned with the new type.
		const exclusions = runtime.app.vcs.syncExclusions(loaded.root, loaded.config, true, [plan.config.type]);
		if (!exclusions.ok) {
			return tools.message.throw(exclusions.event, { values: { value: exclusions.value } });
		}
		const exclusionsChanged = exclusions.reports.some((report) => report.changed);

		const setupItems = [
			...exclusions.reports.flatMap((report) => [
				...report.added.map((name) => `exclusion "${name}"`),
				...report.removed.map((name) => `exclusion "${name}" removed`)
			]),
			...setup.files.map((file) => file.path),
			...Object.keys(setup.devDependencies).map((name) => `devDependencies "${name}"`),
			...Object.entries(setup.dependencyBuilds).map(([name, allowed]) => `${setup.buildsSetting.key} "${name}": ${String(allowed)}`)
		].join(", ");

		if (dryRun) {
			await tools.console.info(tools.i18n.text("projectInitDryRun", {
				values: { name: plan.config.name, type: plan.config.type, path: plan.path }
			}));
			if (files.length > 0) {
				await tools.console.info(tools.i18n.text("projectInitDryRunFiles", { values: { items: files.map((file) => file.path).join(", ") } }));
			}
			if (setupItems !== "") {
				await tools.console.info(tools.i18n.text("toolchainSetupDryRun", { values: { items: setupItems } }));
			}
			return;
		}

		const confirmation = await confirmChange(runtime.app, setupItems === ""
			? tools.i18n.text("confirmProjectInit", {
				values: { name: plan.config.name, type: plan.config.type, path: plan.path }
			})
			: tools.i18n.text("confirmProjectInitSetup", {
				values: { name: plan.config.name, type: plan.config.type, path: plan.path, items: setupItems }
			}));
		if (!confirmation.ok) {
			return tools.message.throw(confirmation.event);
		}
		await tools.console.debug(tools.i18n.text(confirmation.by === "yes" ? "confirmedByYes" : "confirmedByUser"));

		// Toolchain scripts of the (validated) type: written in the package manifest.
		const scripts = runtime.app.toolchain.scripts(plan.config.type, loaded.config.rules);
		const fields = runtime.app.toolchain.manifestFields(plan.config.type, loaded.config.rules);
		const result = runtime.app.projects.init(loaded.root, loaded.config, { ...request, fields, scripts, files, dryRun: false });
		if (!result.ok) {
			return tools.message.throw(result.event, { values: { value: result.value } });
		}

		for (const created of result.created) {
			await tools.console.debug(tools.i18n.text("projectInitCreated", { values: { path: created } }));
		}

		const applied = runtime.app.toolchain.setup(loaded.root, setup);
		if (!applied.ok) {
			return tools.message.throw("toolchainSetupFailed", { values: { file: applied.file } });
		}
		for (const written of applied.written) {
			await tools.console.debug(tools.i18n.text("projectInitCreated", { values: { path: written } }));
		}

		if (exclusionsChanged) {
			const synced = runtime.app.vcs.syncExclusions(loaded.root, loaded.config, false);
			if (!synced.ok) {
				return tools.message.throw(synced.event, { values: { value: synced.value } });
			}
			for (const report of synced.reports.filter((entry) => entry.changed)) {
				await tools.console.debug(tools.i18n.text("projectInitCreated", { values: { path: report.file } }));
			}
		}

		await tools.console.info({
			success: true,
			data: tools.i18n.text("projectInitDone", {
				values: { name: result.config.name, type: result.config.type, path: result.path }
			})
		});

		if (Object.keys(setup.devDependencies).length > 0) {
			await tools.console.info(tools.i18n.text("toolchainSetupInstall", {
				values: { packageManager: loaded.config.packageManager, names: Object.keys(setup.devDependencies).join(", ") }
			}));
		}
	});

	cli.hooks().onModuleAction("projects", "list", async ({ tools, runtime }) => {

		const target = runtime.app.data.target;
		const workspace = target === undefined ? undefined : targetWorkspace(target);

		if (workspace === undefined) {
			return tools.message.throw("targetNotSupported", {
				values: { action: "projects list", target: target?.target ?? "[unknown]" }
			});
		}

		await tools.console.debug(tools.i18n.text("projectsListRequest", { values: { workspace } }));

		const loaded = runtime.app.workspaces.load(workspace);
		if (!loaded.ok) {
			return tools.message.throw(loaded.event, { values: { file: loaded.file, detail: loaded.detail } });
		}

		const result = runtime.app.projects.list(loaded.root, loaded.config);

		if (!result.exists) {
			await tools.console.info(tools.i18n.text("projectsListNoDir", { values: { projectsDir: result.projectsDir } }), { channel: "default" });
			return;
		}

		if (result.entries.length === 0) {
			await tools.console.info(tools.i18n.text("projectsListEmpty", { values: { projectsDir: result.projectsDir } }), { channel: "default" });
			return;
		}

		await tools.console.info(tools.i18n.text("projectsListRoot", {
			values: { root: result.root, projectsDir: result.projectsDir }
		}), { channel: "default" });
		await tools.console.info(result.entries.map((entry) => {
			const state = projectStateText(entry);
			return {
				Name: entry.state === "ok" ? entry.config.name : "-",
				Type: entry.state === "ok" ? entry.config.type : "-",
				Path: entry.path,
				State: tools.i18n.text(state.key, { values: state.values })
			};
		}), { channel: "default", prefix: false });
	});

	cli.hooks().onModuleAction("projects", "check", async ({ tools, runtime, args }) => {

		const target = runtime.app.data.target;
		const workspace = target === undefined ? undefined : targetWorkspace(target);

		if (workspace === undefined) {
			return tools.message.throw("targetNotSupported", {
				values: { action: "projects check", target: target?.target ?? "[unknown]" }
			});
		}

		if (args.length > 0) {
			return tools.message.throw("projectArgsInvalid", { values: { usage: "wsc projects check (from a project: this project, from the workspace: every project)" } });
		}

		const loaded = runtime.app.workspaces.load(workspace);
		if (!loaded.ok) {
			return tools.message.throw(loaded.event, { values: { file: loaded.file, detail: loaded.detail } });
		}

		// From a project: this project only. From the workspace: every project.
		const project = target?.target === "[project]" ? target.project : undefined;
		await tools.console.debug(tools.i18n.text("projectsCheckRequest", { values: { scope: project ?? loaded.root } }));

		const result = runtime.app.projects.check(loaded.root, loaded.config, project);

		for (const path of result.unmanaged) {
			await tools.message.warn("projectUnmanagedWarning", { values: { path } });
		}

		// Findings breaking a rule follow its severity (off: left out), the others are errors.
		const render = (text: TextRef): string => tools.i18n.text(text.key, { values: text.values });
		const errors: string[] = [];
		let warnings = result.unmanaged.length;

		for (const { item, reason, rule } of projectsCheckItems(result.projects)) {
			const severity = findingSeverity(rule, loaded.config.rules);
			if (severity === "off") continue;
			const line = findingText(render, {
				key: item.key,
				values: reason === undefined ? item.values : { ...item.values, reason: render(reason) }
			}, rule);
			if (severity === "error") {
				errors.push(render({ key: "checkItemLine", values: { item: line } }));
				continue;
			}
			warnings++;
			await tools.message.warn("workspaceCheckWarning", { values: { item: line } });
		}

		// Toolchain of the checked valid projects: root setup of their types, their scripts.
		const paths = new Set(result.projects.map((entry) => entry.path));
		const valid = runtime.app.projects.list(loaded.root, loaded.config).entries.flatMap((entry): TCProject[] =>
			entry.state === "ok" && paths.has(entry.path) ? [{ path: entry.path, config: entry.config }] : []
		);
		const toolchain = runtime.app.toolchain.check(loaded.root, loaded.config, valid);

		for (const issue of toolchain.errors) {
			const line = findingText(render, toolchainCheckIssueText(issue), "rule" in issue ? issue.rule : undefined);
			errors.push(render({ key: "checkItemLine", values: { item: line } }));
		}
		for (const issue of toolchain.warnings) {
			warnings++;
			await tools.message.warn("toolchainCheckWarning", {
				values: { item: findingText(render, toolchainCheckIssueText(issue), "rule" in issue ? issue.rule : undefined) }
			});
		}

		if (errors.length > 0) {
			return tools.message.throw("projectsCheckFailed", {
				values: { count: String(errors.length), issues: errors.join("\n") }
			});
		}

		if (result.projects.length === 0) {
			await tools.console.info(tools.i18n.text("projectsCheckNone", { values: { projectsDir: result.projectsDir } }));
			return;
		}

		await tools.console.info({
			success: true,
			data: warnings === 0
				? tools.i18n.text("projectsCheckHealthy", { values: { count: String(result.projects.length) } })
				: tools.i18n.text("projectsCheckWarnings", {
					values: { count: String(result.projects.length), warnings: String(warnings) }
				})
		});
	});
}
