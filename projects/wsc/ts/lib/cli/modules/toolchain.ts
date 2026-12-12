import { cli } from "@app";
import { ToolchainScriptCapabilities } from "@data";
import { confirmChange, projectsCheckItems, targetWorkspace, toolchainIssueText, toolchainSkipText } from "@helpers";
import type { TCProject } from "@types";

/**
 * One module per script capability (`wsc lint`, `wsc typecheck`, ...), same
 * behaviour for all: from a project, this project; from the workspace,
 * every project, one at a time, stopping at the first failure.
 */
export const ToolchainModule = () => {

	for (const capability of ToolchainScriptCapabilities) cli.hooks().onModuleAction(capability, "__defaultAction__", async ({ tools, runtime, args }) => {
		const target = runtime.app.data.target;
		const workspace = target === undefined ? undefined : targetWorkspace(target);

		if (workspace === undefined) {
			return tools.message.throw("targetNotSupported", {
				values: { action: capability, target: target?.target ?? "[unknown]" }
			});
		}

		if (args.length > 0) {
			return tools.message.throw("toolchainArgsInvalid", {
				values: { usage: `wsc ${capability} (from a project: this project, from the workspace: every project)` }
			});
		}

		const loaded = runtime.app.workspaces.load(workspace);
		if (!loaded.ok) {
			return tools.message.throw(loaded.event, { values: { file: loaded.file, detail: loaded.detail } });
		}

		// From a project: this project only. From the workspace: every project.
		const project = target?.target === "[project]" ? target.project : undefined;
		await tools.console.debug(tools.i18n.text("toolchainRequest", { values: { capability, scope: project ?? loaded.root } }));

		// 1. The projects must be sound: same rules as `wsc projects check`.
		const checked = runtime.app.projects.check(loaded.root, loaded.config, project);

		for (const path of checked.unmanaged) {
			await tools.message.warn("projectUnmanagedWarning", { values: { path } });
		}

		const errors = projectsCheckItems(checked.projects).map(({ item, reason }) => tools.i18n.text("checkItemLine", {
			values: {
				item: tools.i18n.text(item.key, {
					values: reason === undefined ? item.values : { ...item.values, reason: tools.i18n.text(reason.key, { values: reason.values }) }
				})
			}
		}));

		if (errors.length > 0) {
			return tools.message.throw("projectsCheckFailed", {
				values: { count: String(errors.length), issues: errors.join("\n") }
			});
		}

		// 2. Plan: language referential of each project and its package scripts.
		const paths = new Set(checked.projects.map((entry) => entry.path));
		const projects = runtime.app.projects.list(loaded.root, loaded.config).entries.flatMap((entry): TCProject[] =>
			entry.state === "ok" && paths.has(entry.path) ? [{ path: entry.path, config: entry.config }] : []
		);

		const plan = runtime.app.toolchain.plan(capability, loaded.root, projects);

		if (plan.issues.length > 0) {
			const issues = plan.issues.map((issue) => {
				const text = toolchainIssueText(capability, issue);
				return tools.i18n.text("checkItemLine", { values: { item: tools.i18n.text(text.key, { values: text.values }) } });
			});
			return tools.message.throw("toolchainNotReady", {
				values: { capability, count: String(issues.length), issues: issues.join("\n") }
			});
		}

		for (const skip of plan.skipped) {
			const text = toolchainSkipText(capability, skip);
			await tools.console.info(tools.i18n.text(text.key, { values: text.values }));
		}

		if (plan.run.length === 0) {
			await tools.console.info(tools.i18n.text("toolchainNothingToRun", { values: { capability } }));
			return;
		}

		// A workspace run is long and easy to start by mistake (one believes being
		// in a project): confirmed like a change, skipped by -y.
		if (project === undefined) {
			const confirmation = await confirmChange(runtime.app, tools.i18n.text("confirmToolchainWorkspace", {
				values: {
					capability,
					count: String(plan.run.length),
					root: loaded.root,
					projects: plan.run.map((entry) => entry.path).join(", ")
				}
			}));
			if (!confirmation.ok) {
				return tools.message.throw(confirmation.event);
			}
			await tools.console.debug(tools.i18n.text(confirmation.by === "yes" ? "confirmedByYes" : "confirmedByUser"));
		}

		// 3. Run each project's script through the package manager, one at a time,
		// stopping at the first failure. The tool output goes straight to the terminal.
		for (const entry of plan.run) {
			await tools.console.info(tools.i18n.text("toolchainRunning", { values: { capability, path: entry.path } }));
			const result = await runtime.app.toolchain.run(capability, loaded.root, entry);

			if (result.ok) continue;

			switch (result.reason) {
				case "spawn":
					return tools.message.throw("toolchainProcessFailed", { values: { command: result.command, detail: result.detail } });
				case "exit":
					return tools.message.throw("toolchainFailed", {
						values: {
							capability,
							path: entry.path,
							command: result.command,
							reason: tools.i18n.text("toolchainFailureExit", { values: { code: String(result.code) } })
						}
					});
				case "signal":
					return tools.message.throw("toolchainFailed", {
						values: {
							capability,
							path: entry.path,
							command: result.command,
							reason: tools.i18n.text("toolchainFailureSignal", { values: { signal: result.signal } })
						}
					});
			}
		}

		await tools.console.info({
			success: true,
			data: tools.i18n.text("toolchainDone", { values: { capability, count: String(plan.run.length) } })
		});
	});
}
