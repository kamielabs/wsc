import { cli } from "@app";
import { confirmChange, targetWorkspace } from "@helpers";
import type { RuleChange } from "@types";

export const RulesModule = () => {

	cli.hooks().onModuleAction("rules", "list", async ({ tools, runtime, args }) => {

		const target = runtime.app.data.target;
		const workspace = target === undefined ? undefined : targetWorkspace(target);

		if (workspace === undefined) {
			return tools.message.throw("targetNotSupported", {
				values: { action: "rules list", target: target?.target ?? "[unknown]" }
			});
		}

		if (args.length > 0) {
			return tools.message.throw("rulesArgsInvalid", { values: { usage: "wsc rules list" } });
		}

		const loaded = runtime.app.workspaces.load(workspace);
		if (!loaded.ok) {
			return tools.message.throw(loaded.event, { values: { file: loaded.file, detail: loaded.detail } });
		}

		await tools.console.debug(tools.i18n.text("rulesListRequest", { values: { workspace: loaded.root } }));

		await tools.console.info(runtime.app.rules.list(loaded.root, loaded.config).map((entry) => ({
			Rule: entry.id,
			Scope: entry.scope,
			Default: entry.default,
			Severity: entry.severity,
			Source: entry.source,
			Description: tools.i18n.text(entry.description.key, { values: entry.description.values })
		})), { channel: "default", prefix: false });
	});

	// set and remove: validate first (nothing written), confirm, then write.
	const change = (action: "set" | "remove", usage: string, request: (args: readonly string[]) => RuleChange | undefined) =>
		cli.hooks().onModuleAction("rules", action, async ({ tools, runtime, args, options }) => {

			const target = runtime.app.data.target;
			const workspace = target === undefined ? undefined : targetWorkspace(target);

			if (workspace === undefined) {
				return tools.message.throw("targetNotSupported", {
					values: { action: `rules ${action}`, target: target?.target ?? "[unknown]" }
				});
			}

			const requested = request(args);
			// Action flags go before the arguments: a late flag reaches us as an argument.
			if (requested === undefined || args.some((arg) => arg.startsWith("-"))) {
				return tools.message.throw("rulesArgsInvalid", { values: { usage } });
			}

			const loaded = runtime.app.workspaces.load(workspace);
			if (!loaded.ok) {
				return tools.message.throw(loaded.event, { values: { file: loaded.file, detail: loaded.detail } });
			}

			const plan = runtime.app.rules.change(loaded.root, loaded.config, requested, true);
			if (!plan.ok) {
				return tools.message.throw(plan.event, { values: { id: plan.id, value: plan.value, file: plan.file, detail: "rules" } });
			}

			if (options["dry-run"] === true) {
				await tools.console.info(tools.i18n.text("ruleChangeDryRun", { values: { id: plan.id, value: plan.value, file: plan.file } }));
				return;
			}

			const confirmation = await confirmChange(runtime.app, tools.i18n.text(
				requested.kind === "set" ? "confirmRuleSet" : "confirmRuleRemove",
				{ values: { id: plan.id, value: plan.value, file: plan.file } }
			));
			if (!confirmation.ok) {
				return tools.message.throw(confirmation.event);
			}
			await tools.console.debug(tools.i18n.text(confirmation.by === "yes" ? "confirmedByYes" : "confirmedByUser"));

			const result = runtime.app.rules.change(loaded.root, loaded.config, requested, false);
			if (!result.ok) {
				return tools.message.throw(result.event, { values: { id: result.id, value: result.value, file: result.file, detail: "rules" } });
			}

			await tools.message.info(result.event, { values: { id: result.id, value: result.value, file: result.file } });
		});

	change("set", "wsc rules set [--dry-run] <id> <error|warning|off>", (args) => {
		const [id, severity] = args;
		return args.length === 2 && id !== undefined && severity !== undefined ? { kind: "set", id, severity } : undefined;
	});

	change("remove", "wsc rules remove [--dry-run] <id>", (args) => {
		const [id] = args;
		return args.length === 1 && id !== undefined ? { kind: "remove", id } : undefined;
	});
}
