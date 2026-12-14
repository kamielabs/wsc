import { cli } from "@app";
import {
	confirmChange,
	findingSeverity,
	findingText,
	manifestIssueText,
	pinIssueText,
	projectsCheckItems,
	targetWorkspace,
	toolchainCheckIssueText
} from "@helpers";
import type { RuleRef, TextRef } from "@types";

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

		// The workspace is pinned to the package manager version installed here.
		const version = await runtime.app.workspaces.packageManagerVersion();
		if (!version.ok) {
			return tools.message.throw("packageManagerUnavailable", { values: { command: version.command, detail: version.detail } });
		}

		// Defaults: root = WSC working directory, name = root directory name (manager).
		const request = {
			cwd: runtime.app.data.cwd,
			root: tools.paths.resolve(rootOption),
			name: nameOption,
			projectsPath: projectsOption,
			packageManagerVersion: version.version
		};

		// Validate first (nothing created), confirm, then create.
		const plan = runtime.app.workspaces.init({ ...request, dryRun: true });
		if (!plan.ok) {
			return tools.message.throw(plan.event, { values: { value: plan.value } });
		}

		const confirmation = await confirmChange(runtime.app, tools.i18n.text("confirmWorkspaceInit", {
			values: { name: plan.config.name, root: plan.root, projects: plan.config.paths.projects, pin: plan.pin }
		}));
		if (!confirmation.ok) {
			return tools.message.throw(confirmation.event);
		}
		await tools.console.debug(tools.i18n.text(confirmation.by === "yes" ? "confirmedByYes" : "confirmedByUser"));

		const result = runtime.app.workspaces.init({ ...request, dryRun: false });
		if (!result.ok) {
			return tools.message.throw(result.event, { values: { value: result.value } });
		}

		await tools.console.debug(tools.i18n.text("workspaceInitRequest", {
			values: { root: result.root, name: result.config.name, projects: result.config.paths.projects }
		}));

		for (const created of result.created) {
			await tools.console.debug(tools.i18n.text("workspaceInitCreated", { values: { path: created } }));
		}

		await tools.console.info({
			success: true,
			data: tools.i18n.text("workspaceInitDone", {
				values: {
					name: result.config.name,
					root: result.root,
					packageManager: result.pin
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

		const result = runtime.app.workspaces.check(loaded.root, loaded.config);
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

		// Findings breaking a rule follow its severity (off: left out), the others are errors.
		const render = (text: TextRef): string => tools.i18n.text(text.key, { values: text.values });
		const reportFinding = async (item: TextRef, rule: RuleRef | undefined): Promise<void> => {
			const severity = findingSeverity(rule, loaded.config.rules);
			if (severity === "off") return;
			const line = findingText(render, item, rule);
			if (severity === "error") {
				errors.push(line);
				return;
			}
			warnings++;
			await tools.message.warn("workspaceCheckWarning", { values: { item: line } });
		};

		// Root package manifest: same name as the workspace.
		if (result.manifest !== undefined) {
			await reportFinding(manifestIssueText(".", result.manifest), result.manifest.kind === "manifestMismatch" ? result.manifest.rule : undefined);
		}

		// Root package manifest: package manager pin (missing: rule, other manager: error).
		if (result.pin !== undefined) {
			await reportFinding(pinIssueText(result.pin), result.pin.kind === "missing" ? result.pin.rule : undefined);
		}

		// Projects: findings, and directories that are not WSC projects (warnings).
		for (const path of result.projects.unmanaged) {
			warnings++;
			await tools.message.warn("projectUnmanagedWarning", { values: { path } });
		}
		for (const { item, reason, rule } of projectsCheckItems(result.projects.projects)) {
			await reportFinding({
				key: item.key,
				values: reason === undefined ? item.values : { ...item.values, reason: render(reason) }
			}, rule);
		}

		// Toolchain: root setup of the project types in use, project scripts (already sorted by severity).
		for (const issue of result.toolchain.errors) {
			errors.push(findingText(render, toolchainCheckIssueText(issue), "rule" in issue ? issue.rule : undefined));
		}
		for (const issue of result.toolchain.warnings) {
			warnings++;
			await tools.message.warn("toolchainCheckWarning", {
				values: { item: findingText(render, toolchainCheckIssueText(issue), "rule" in issue ? issue.rule : undefined) }
			});
		}

		if (errors.length > 0) {
			return tools.message.throw("workspaceCheckFailed", {
				values: {
					count: String(errors.length),
					issues: errors.map((item) => tools.i18n.text("checkItemLine", { values: { item } })).join("\n")
				}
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
