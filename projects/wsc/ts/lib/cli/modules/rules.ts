import { cli } from "@app";
import { targetWorkspace } from "@helpers";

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
}
