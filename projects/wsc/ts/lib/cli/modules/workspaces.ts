import path from "node:path";
import { cli } from "@app";
import { targetWorkspace } from "@helpers";

export const initModule = () => {
	cli.hooks().onModuleAction("workspaces", "init", async ({ tools, runtime, options }) => {

		const target = runtime.app.data.target;

		if (target?.target !== "[global]") {
			return tools.message.throw("workspaceInitInvalidTarget");
		}

		// Value options are parsed as text: anything else is a contract violation.
		for (const [option, value] of [
			["root", options.root],
			["name", options.name],
			["projects-path", options["projects-path"]]
		] as const) {
			if (value !== undefined && typeof value !== "string") {
				return tools.message.throw("optionInvalidValue", { values: { option } });
			}
		}

		const rootOption = typeof options.root === "string" ? options.root : ".";
		const nameOption = typeof options.name === "string" ? options.name : undefined;
		const projectsOption = typeof options["projects-path"] === "string" ? options["projects-path"] : "projects";

		// Defaults: root = WSC working directory, name = root directory name.
		const cwd = runtime.app.data.cwd;
		const root = path.resolve(cwd, tools.paths.resolve(rootOption));
		const name = nameOption ?? path.basename(root);
		const projectsPath = projectsOption;

		const sandbox = runtime.app.data.sandbox;
		if (sandbox !== undefined) {
			const relative = path.relative(sandbox, root);
			if (relative.startsWith("..") || path.isAbsolute(relative)) {
				return tools.message.throw("workspaceInitOutsideSandbox", { values: { value: root } });
			}
		}

		await tools.console.debug(tools.i18n.text("workspaceInitRequest", {
			values: { root, name, projects: projectsPath }
		}));

		const result = runtime.app.workspaces.init({ root, name, projectsPath });

		if (!result.ok) {
			return tools.message.throw(result.event, { values: { value: result.value } });
		}

		for (const created of result.created) {
			await tools.console.debug(tools.i18n.text("workspaceInitCreated", { values: { path: created } }));
		}

		await tools.console.info({
			success: true,
			data: tools.i18n.text("workspaceInitDone", {
				values: {
					name: result.config.name,
					root: result.root,
					packageManager: result.config.packageManager
				}
			})
		});
	});

	cli.hooks().onModuleAction("workspaces", "check", async ({ tools, runtime }) => {

		const target = runtime.app.data.target;
		const workspace = target === undefined ? undefined : targetWorkspace(target);

		if (workspace === undefined) {
			return tools.message.throw("targetNotSupported", {
				values: { action: "workspaces check", target: target?.target ?? "[unknown]" }
			});
		}

		await tools.console.debug(tools.i18n.text("workspaceCheckRequest", { values: { workspace } }));

		const loaded = runtime.app.workspaces.load(workspace);
		if (!loaded.ok) {
			return tools.message.throw(loaded.event, { values: { file: loaded.file, detail: loaded.detail } });
		}

		await tools.console.debug(tools.i18n.text("workspaceConfigLoaded", {
			values: {
				file: loaded.file,
				name: loaded.config.name,
				version: String(loaded.config.version),
				packageManager: loaded.config.packageManager,
				versionControl: loaded.config.versionControl,
				projects: loaded.config.paths.projects
			}
		}));

		const result = runtime.app.workspaces.check(loaded.root);
		if (!result.ok) {
			return tools.message.throw(result.event, { values: { value: result.value } });
		}

		const errors: string[] = [];
		let warnings = 0;

		for (const report of result.exclusions) {
			await tools.console.debug(tools.i18n.text(
				report.exists ? "workspaceCheckFile" : "workspaceCheckFileMissing",
				{ values: { file: report.file } }
			));

			for (const issue of report.issues) {
				const detail = !report.exists
					? tools.i18n.text("exclusionIssueFileMissing")
					: issue.kind === "reincluded"
						? tools.i18n.text("exclusionIssueReincluded", { values: { line: String(issue.line) } })
						: tools.i18n.text("exclusionIssueMissing");
				const reason = tools.i18n.text(issue.rule.reason);

				if (issue.rule.severity === "error") {
					errors.push(tools.i18n.text("exclusionErrorItem", {
						values: { file: report.file, pattern: issue.rule.name, issue: detail, reason }
					}));
					continue;
				}

				warnings++;
				await tools.message.warn("workspaceExclusionRuleWarning", {
					values: {
						file: report.file,
						pattern: issue.rule.name,
						issue: detail,
						reason
					}
				});
			}
		}

		if (errors.length > 0) {
			return tools.message.throw("workspaceExclusionRulesMissing", {
				values: { rules: errors.join("; ") }
			});
		}

		await tools.console.info({
			success: true,
			data: warnings === 0
				? tools.i18n.text("workspaceCheckHealthy", { values: { root: result.root } })
				: tools.i18n.text("workspaceCheckWarnings", { values: { root: result.root, count: String(warnings) } })
		});
	});
}
