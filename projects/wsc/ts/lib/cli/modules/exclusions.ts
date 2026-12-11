import { cli } from "@app";
import { confirmChange, targetWorkspace } from "@helpers";
import { WSExclusionChange } from "@types";

export const ExclusionsModule = () => {

	cli.hooks().onModuleAction("vcs.exclusions", "list", async ({ tools, runtime }) => {

		const target = runtime.app.data.target;
		const workspace = target === undefined ? undefined : targetWorkspace(target);

		if (workspace === undefined) {
			return tools.message.throw("targetNotSupported", {
				values: { action: "vcs exclusions list", target: target?.target ?? "[unknown]" }
			});
		}

		await tools.console.debug(tools.i18n.text("exclusionsListRequest", { values: { workspace } }));

		const loaded = runtime.app.workspaces.load(workspace);
		if (!loaded.ok) {
			return tools.message.throw(loaded.event, { values: { file: loaded.file, detail: loaded.detail } });
		}

		const result = runtime.app.workspaces.exclusions(loaded.root, loaded.config);
		if (!result.ok) {
			return tools.message.throw(result.event, { values: { value: result.value } });
		}

		await tools.console.info(tools.i18n.text("exclusionsListRoot", { values: { root: result.root } }), { channel: "default" });
		await tools.console.info(result.entries.map((entry) => ({
			File: entry.file,
			Category: entry.category,
			Name: entry.category !== "unmanaged" && entry.directory ? `${entry.name}/` : entry.name,
			Severity: entry.severity ?? "-",
			Source: entry.source ?? "-",
			Origin: entry.origin ?? "-",
			Status: entry.status ?? "-",
			Line: entry.line === undefined ? "-" : String(entry.line)
		})), { channel: "default", prefix: false });
	});

	cli.hooks().onModuleAction("vcs.exclusions", "set", async ({ tools, runtime, args }) => {

		const target = runtime.app.data.target;
		const workspace = target === undefined ? undefined : targetWorkspace(target);

		if (workspace === undefined) {
			return tools.message.throw("targetNotSupported", {
				values: { action: "vcs exclusions set", target: target?.target ?? "[unknown]" }
			});
		}

		const [name, severity] = args;
		const request: WSExclusionChange | undefined = args.length === 2 && name !== undefined && severity !== undefined
			? { kind: "set", name, severity }
			: undefined;
		// Action flags go before the arguments: a late flag reaches us as an argument.
		if (request === undefined || args.some((arg) => arg.startsWith("-"))) {
			return tools.message.throw("exclusionArgsInvalid", { values: { usage: "wsc vcs exclusions set <name> <error|warning|off>" } });
		}

		const loaded = runtime.app.workspaces.load(workspace);
		if (!loaded.ok) {
			return tools.message.throw(loaded.event, { values: { file: loaded.file, detail: loaded.detail } });
		}

		// Validate first (nothing written), confirm, then write.
		const plan = runtime.app.workspaces.changeExclusions(loaded.root, loaded.config, request, true);
		if (!plan.ok) {
			return tools.message.throw(plan.event, {
				values: { name: plan.name, value: plan.value, file: plan.file, detail: "exclusions" }
			});
		}

		const confirmation = await confirmChange(runtime.app, tools.i18n.text(
			"confirmExclusionSet",
			{ values: { name: plan.name, value: plan.value, file: plan.file } }
		));
		if (!confirmation.ok) {
			return tools.message.throw(confirmation.event);
		}
		await tools.console.debug(tools.i18n.text(confirmation.by === "yes" ? "confirmedByYes" : "confirmedByUser"));

		const result = runtime.app.workspaces.changeExclusions(loaded.root, loaded.config, request, false);
		if (!result.ok) {
			return tools.message.throw(result.event, {
				values: { name: result.name, value: result.value, file: result.file, detail: "exclusions" }
			});
		}

		await tools.message.info(result.event, {
			values: { name: result.name, value: result.value, file: result.file }
		});
	});

	cli.hooks().onModuleAction("vcs.exclusions", "add", async ({ tools, runtime, args, options }) => {

		const target = runtime.app.data.target;
		const workspace = target === undefined ? undefined : targetWorkspace(target);

		if (workspace === undefined) {
			return tools.message.throw("targetNotSupported", {
				values: { action: "vcs exclusions add", target: target?.target ?? "[unknown]" }
			});
		}

		const [name, severity = "error"] = args;
		const request: WSExclusionChange | undefined = args.length >= 1 && args.length <= 2 && name !== undefined
			? { kind: "add", name, directory: options.directory === true, severity }
			: undefined;
		// Action flags go before the arguments: a late flag reaches us as an argument.
		if (request === undefined || args.some((arg) => arg.startsWith("-"))) {
			return tools.message.throw("exclusionArgsInvalid", { values: { usage: "wsc vcs exclusions add [--directory] <name> [error|warning]" } });
		}

		const loaded = runtime.app.workspaces.load(workspace);
		if (!loaded.ok) {
			return tools.message.throw(loaded.event, { values: { file: loaded.file, detail: loaded.detail } });
		}

		// Validate first (nothing written), confirm, then write.
		const plan = runtime.app.workspaces.changeExclusions(loaded.root, loaded.config, request, true);
		if (!plan.ok) {
			return tools.message.throw(plan.event, {
				values: { name: plan.name, value: plan.value, file: plan.file, detail: "exclusions" }
			});
		}

		const confirmation = await confirmChange(runtime.app, tools.i18n.text(
			"confirmExclusionAdd",
			{ values: { name: plan.name, value: plan.value, file: plan.file } }
		));
		if (!confirmation.ok) {
			return tools.message.throw(confirmation.event);
		}
		await tools.console.debug(tools.i18n.text(confirmation.by === "yes" ? "confirmedByYes" : "confirmedByUser"));

		const result = runtime.app.workspaces.changeExclusions(loaded.root, loaded.config, request, false);
		if (!result.ok) {
			return tools.message.throw(result.event, {
				values: { name: result.name, value: result.value, file: result.file, detail: "exclusions" }
			});
		}

		await tools.message.info(result.event, {
			values: { name: result.name, value: result.value, file: result.file }
		});
	});

	cli.hooks().onModuleAction("vcs.exclusions", "remove", async ({ tools, runtime, args }) => {

		const target = runtime.app.data.target;
		const workspace = target === undefined ? undefined : targetWorkspace(target);

		if (workspace === undefined) {
			return tools.message.throw("targetNotSupported", {
				values: { action: "vcs exclusions remove", target: target?.target ?? "[unknown]" }
			});
		}

		const [name] = args;
		const request: WSExclusionChange | undefined = args.length === 1 && name !== undefined
			? { kind: "remove", name }
			: undefined;
		// Action flags go before the arguments: a late flag reaches us as an argument.
		if (request === undefined || args.some((arg) => arg.startsWith("-"))) {
			return tools.message.throw("exclusionArgsInvalid", { values: { usage: "wsc vcs exclusions remove <name>" } });
		}

		const loaded = runtime.app.workspaces.load(workspace);
		if (!loaded.ok) {
			return tools.message.throw(loaded.event, { values: { file: loaded.file, detail: loaded.detail } });
		}

		// Validate first (nothing written), confirm, then write.
		const plan = runtime.app.workspaces.changeExclusions(loaded.root, loaded.config, request, true);
		if (!plan.ok) {
			return tools.message.throw(plan.event, {
				values: { name: plan.name, value: plan.value, file: plan.file, detail: "exclusions" }
			});
		}

		const confirmation = await confirmChange(runtime.app, tools.i18n.text(
			"confirmExclusionRemove",
			{ values: { name: plan.name, value: plan.value, file: plan.file } }
		));
		if (!confirmation.ok) {
			return tools.message.throw(confirmation.event);
		}
		await tools.console.debug(tools.i18n.text(confirmation.by === "yes" ? "confirmedByYes" : "confirmedByUser"));

		const result = runtime.app.workspaces.changeExclusions(loaded.root, loaded.config, request, false);
		if (!result.ok) {
			return tools.message.throw(result.event, {
				values: { name: result.name, value: result.value, file: result.file, detail: "exclusions" }
			});
		}

		await tools.message.info(result.event, {
			values: { name: result.name, value: result.value, file: result.file }
		});
	});

	cli.hooks().onModuleAction("vcs.exclusions", "sync", async ({ tools, runtime, args, options }) => {

		const target = runtime.app.data.target;
		const workspace = target === undefined ? undefined : targetWorkspace(target);

		if (workspace === undefined) {
			return tools.message.throw("targetNotSupported", {
				values: { action: "vcs exclusions sync", target: target?.target ?? "[unknown]" }
			});
		}

		if (args.length > 0) {
			return tools.message.throw("exclusionArgsInvalid", { values: { usage: "wsc vcs exclusions sync [--dry-run]" } });
		}

		const loaded = runtime.app.workspaces.load(workspace);
		if (!loaded.ok) {
			return tools.message.throw(loaded.event, { values: { file: loaded.file, detail: loaded.detail } });
		}

		const dryRun = options["dry-run"] === true;

		// Always plan first (nothing written): the plan is what the user confirms.
		const plan = runtime.app.workspaces.syncExclusions(loaded.root, loaded.config, true);
		if (!plan.ok) {
			return tools.message.throw(plan.event, { values: { value: plan.value } });
		}

		let count = 0;
		for (const report of plan.reports) {
			if (!report.changed) {
				await tools.console.debug(tools.i18n.text("exclusionsSyncFileUnchanged", { values: { file: report.file } }));
				continue;
			}

			count++;
			await tools.console.info(tools.i18n.text(
				report.created ? "exclusionsSyncFileCreated" : "exclusionsSyncFileChanged",
				{ values: { file: report.file } }
			));
			for (const pattern of report.added) {
				await tools.console.info(tools.i18n.text("exclusionsSyncAdded", { values: { pattern } }));
			}
			for (const pattern of report.removed) {
				await tools.console.info(tools.i18n.text("exclusionsSyncRemoved", { values: { pattern } }));
			}
		}

		// Dry run, or nothing to write: no confirmation needed.
		if (dryRun || count === 0) {
			await tools.message.info(dryRun ? "exclusionsSyncDryRun" : "exclusionsSyncDone", {
				values: { count: String(count), root: plan.root }
			});
			return;
		}

		const confirmation = await confirmChange(runtime.app, tools.i18n.text("confirmExclusionsSync", { values: { count: String(count) } }));
		if (!confirmation.ok) {
			return tools.message.throw(confirmation.event);
		}
		await tools.console.debug(tools.i18n.text(confirmation.by === "yes" ? "confirmedByYes" : "confirmedByUser"));

		const result = runtime.app.workspaces.syncExclusions(loaded.root, loaded.config, false);
		if (!result.ok) {
			return tools.message.throw(result.event, { values: { value: result.value } });
		}

		await tools.message.info("exclusionsSyncDone", {
			values: { count: String(result.reports.filter((report) => report.changed).length), root: result.root }
		});
	});
}
