import { cli } from "@app";
import { targetWorkspace } from "@helpers";

export const ExclusionsModule = () => {

	cli.hooks().onModuleAction("exclusions", "list", async ({ tools, runtime }) => {

		const target = runtime.app.data.target;
		const workspace = target === undefined ? undefined : targetWorkspace(target);

		if (workspace === undefined) {
			return tools.message.throw("targetNotSupported", {
				values: { action: "exclusions list", target: target?.target ?? "[unknown]" }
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

		await tools.console.info(result.entries.map((entry) => ({
			File: entry.file,
			Name: entry.directory ? `${entry.name}/` : entry.name,
			Severity: entry.severity,
			Source: entry.source,
			Origin: entry.origin,
			Status: entry.status
		})));
	});
}
