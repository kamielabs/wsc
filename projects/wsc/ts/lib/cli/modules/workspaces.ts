import path from "node:path";
import { cli } from "@app";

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

		await tools.console.debug(`Workspace init request: root=${root} name=${name} projects=${projectsPath}`);

		const result = runtime.app.workspaces.init({ root, name, projectsPath });

		if (!result.ok) {
			const values = { value: result.value };
			switch (result.code) {
				case "ws.init.forbidden.path":
					return tools.message.throw("workspaceInitForbiddenPath", { values });
				case "ws.init.outside.user.home":
					return tools.message.throw("workspaceInitOutsideHome", { values });
				case "ws.init.invalid.name":
					return tools.message.throw("workspaceInitInvalidName", { values });
				case "ws.init.invalid.projects.path":
					return tools.message.throw("workspaceInitInvalidProjectsPath", { values });
				case "ws.init.not.directory":
					return tools.message.throw("workspaceInitNotDirectory", { values });
				case "ws.init.already.managed":
					return tools.message.throw("workspaceInitAlreadyManaged", { values });
				case "ws.init.not.empty":
					return tools.message.throw("workspaceInitNotEmpty", { values });
			}
		}

		for (const created of result.created) {
			await tools.console.debug(`Created: ${created}`);
		}

		await tools.console.info({
			success: true,
			data: `Workspace "${result.config.name}" initialized in ${result.root} (${result.config.packageManager})`
		});
	});

	cli.hooks().onModuleAction("workspaces", "check", async ({ tools, runtime }) => {

		const target = runtime.app.data.target;
		const workspace =
			target?.target === "[workspace]" ? target.workspace
				: target?.target === "[project]" ? target.workspace
					: undefined;

		if (workspace === undefined) {
			return tools.message.throw("targetNotSupported", {
				values: { action: "workspaces check", target: target?.target ?? "[unknown]" }
			});
		}

		await tools.console.debug(`Workspace check: ${workspace}`);

		const result = runtime.app.workspaces.check(workspace);
		const errors: string[] = [];
		let warnings = 0;

		for (const report of result.gitignore) {
			await tools.console.debug(`Checked: ${report.file}${report.exists ? "" : " (missing)"}`);

			for (const issue of report.issues) {
				const detail = !report.exists
					? "file missing"
					: issue.kind === "negated"
						? `re-included by "!" at line ${issue.line}`
						: "no rule";

				if (issue.rule.severity === "error") {
					errors.push(`${report.file}: "${issue.rule.pattern}" (${detail}, ${issue.rule.reason})`);
					continue;
				}

				warnings++;
				await tools.message.warn("workspaceGitignoreRuleWarning", {
					values: {
						file: report.file,
						pattern: issue.rule.pattern,
						issue: detail,
						reason: issue.rule.reason
					}
				});
			}
		}

		if (errors.length > 0) {
			return tools.message.throw("workspaceGitignoreRulesMissing", {
				values: { rules: errors.join("; ") }
			});
		}

		await tools.console.info({
			success: true,
			data: warnings === 0
				? `Workspace ${result.root} is healthy`
				: `Workspace ${result.root} checked with ${warnings} warning(s)`
		});
	});
}
