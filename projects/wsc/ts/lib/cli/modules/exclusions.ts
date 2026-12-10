import { cli } from "@app";
import { targetWorkspace } from "@helpers";
import { WSExclusionChange } from "@types";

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

		await tools.console.info(tools.i18n.text("exclusionsListRoot", { values: { root: result.root } }));
		await tools.console.info(result.entries.map((entry) => ({
			File: entry.file,
			Category: entry.category,
			Name: entry.category !== "unmanaged" && entry.directory ? `${entry.name}/` : entry.name,
			Severity: entry.severity ?? "-",
			Source: entry.source ?? "-",
			Origin: entry.origin ?? "-",
			Status: entry.status ?? "-",
			Line: entry.line === undefined ? "-" : String(entry.line)
		})));
	});

	cli.hooks().onModuleAction("exclusions", "set", async ({ tools, runtime, args }) => {

		const target = runtime.app.data.target;
		const workspace = target === undefined ? undefined : targetWorkspace(target);

		if (workspace === undefined) {
			return tools.message.throw("targetNotSupported", {
				values: { action: "exclusions set", target: target?.target ?? "[unknown]" }
			});
		}

		const [name, severity] = args;
		const request: WSExclusionChange | undefined = args.length === 2 && name !== undefined && severity !== undefined
			? { kind: "set", name, severity }
			: undefined;
		// Action flags go before the arguments: a late flag reaches us as an argument.
		if (request === undefined || args.some((arg) => arg.startsWith("-"))) {
			return tools.message.throw("exclusionArgsInvalid", { values: { usage: "wsc exclusions set <name> <error|warning|off>" } });
		}

		const loaded = runtime.app.workspaces.load(workspace);
		if (!loaded.ok) {
			return tools.message.throw(loaded.event, { values: { file: loaded.file, detail: loaded.detail } });
		}

		const result = runtime.app.workspaces.changeExclusions(loaded.root, loaded.config, request);
		if (!result.ok) {
			return tools.message.throw(result.event, {
				values: { name: result.name, value: result.value, file: result.file, detail: "exclusions" }
			});
		}

		await tools.message.info(result.event, {
			values: { name: result.name, value: result.value, file: result.file }
		});
	});

	cli.hooks().onModuleAction("exclusions", "add", async ({ tools, runtime, args, options }) => {

		const target = runtime.app.data.target;
		const workspace = target === undefined ? undefined : targetWorkspace(target);

		if (workspace === undefined) {
			return tools.message.throw("targetNotSupported", {
				values: { action: "exclusions add", target: target?.target ?? "[unknown]" }
			});
		}

		const [name, severity = "error"] = args;
		const request: WSExclusionChange | undefined = args.length >= 1 && args.length <= 2 && name !== undefined
			? { kind: "add", name, directory: options.directory === true, severity }
			: undefined;
		// Action flags go before the arguments: a late flag reaches us as an argument.
		if (request === undefined || args.some((arg) => arg.startsWith("-"))) {
			return tools.message.throw("exclusionArgsInvalid", { values: { usage: "wsc exclusions add [--directory] <name> [error|warning]" } });
		}

		const loaded = runtime.app.workspaces.load(workspace);
		if (!loaded.ok) {
			return tools.message.throw(loaded.event, { values: { file: loaded.file, detail: loaded.detail } });
		}

		const result = runtime.app.workspaces.changeExclusions(loaded.root, loaded.config, request);
		if (!result.ok) {
			return tools.message.throw(result.event, {
				values: { name: result.name, value: result.value, file: result.file, detail: "exclusions" }
			});
		}

		await tools.message.info(result.event, {
			values: { name: result.name, value: result.value, file: result.file }
		});
	});

	cli.hooks().onModuleAction("exclusions", "remove", async ({ tools, runtime, args }) => {

		const target = runtime.app.data.target;
		const workspace = target === undefined ? undefined : targetWorkspace(target);

		if (workspace === undefined) {
			return tools.message.throw("targetNotSupported", {
				values: { action: "exclusions remove", target: target?.target ?? "[unknown]" }
			});
		}

		const [name] = args;
		const request: WSExclusionChange | undefined = args.length === 1 && name !== undefined
			? { kind: "remove", name }
			: undefined;
		// Action flags go before the arguments: a late flag reaches us as an argument.
		if (request === undefined || args.some((arg) => arg.startsWith("-"))) {
			return tools.message.throw("exclusionArgsInvalid", { values: { usage: "wsc exclusions remove <name>" } });
		}

		const loaded = runtime.app.workspaces.load(workspace);
		if (!loaded.ok) {
			return tools.message.throw(loaded.event, { values: { file: loaded.file, detail: loaded.detail } });
		}

		const result = runtime.app.workspaces.changeExclusions(loaded.root, loaded.config, request);
		if (!result.ok) {
			return tools.message.throw(result.event, {
				values: { name: result.name, value: result.value, file: result.file, detail: "exclusions" }
			});
		}

		await tools.message.info(result.event, {
			values: { name: result.name, value: result.value, file: result.file }
		});
	});
}
