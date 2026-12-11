import { cli } from "@app";
import { ProjectTypes } from "@data";
import { canPrompt, confirmChange, targetWorkspace } from "@helpers";
import { PJListEntry, WSCTextKey } from "@types";

/**
 * State column of a listed project, as a text key and its detail.
 */
const projectState = (entry: PJListEntry): { key: WSCTextKey; detail: string } => {
	switch (entry.state) {
		case "ok": return { key: "projectStateOk", detail: "" };
		case "unmanaged": return { key: "projectStateUnmanaged", detail: "" };
		case "invalid": {
			const { issue } = entry;
			if (issue.kind === "duplicateName") return { key: "projectIssueDuplicateName", detail: issue.detail };
			switch (issue.event) {
				case "projectConfigMissing": return { key: "projectIssueMissing", detail: issue.detail };
				case "projectConfigInvalidJson": return { key: "projectIssueInvalidJson", detail: issue.detail };
				case "projectConfigUnsupportedVersion": return { key: "projectIssueUnsupportedVersion", detail: issue.detail };
				case "projectConfigUnknownKey": return { key: "projectIssueUnknownKey", detail: issue.detail };
				case "projectConfigInvalid": return { key: "projectIssueInvalid", detail: issue.detail };
			}
		}
	}
};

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
			return tools.message.throw("projectInitArgsInvalid", { values: { usage: "wsc projects init [--type=<type>] [--dry-run] <name>" } });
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
		const plan = runtime.app.projects.init(loaded.root, loaded.config, { ...request, dryRun: true });
		if (!plan.ok) {
			return tools.message.throw(plan.event, { values: { value: plan.value } });
		}

		if (dryRun) {
			await tools.console.info(tools.i18n.text("projectInitDryRun", {
				values: { name: plan.config.name, type: plan.config.type, path: plan.path }
			}));
			return;
		}

		const confirmation = await confirmChange(runtime.app, tools.i18n.text("confirmProjectInit", {
			values: { name: plan.config.name, type: plan.config.type, path: plan.path }
		}));
		if (!confirmation.ok) {
			return tools.message.throw(confirmation.event);
		}
		await tools.console.debug(tools.i18n.text(confirmation.by === "yes" ? "confirmedByYes" : "confirmedByUser"));

		const result = runtime.app.projects.init(loaded.root, loaded.config, { ...request, dryRun: false });
		if (!result.ok) {
			return tools.message.throw(result.event, { values: { value: result.value } });
		}

		for (const created of result.created) {
			await tools.console.debug(tools.i18n.text("projectInitCreated", { values: { path: created } }));
		}

		await tools.console.info({
			success: true,
			data: tools.i18n.text("projectInitDone", {
				values: { name: result.config.name, type: result.config.type, path: result.path }
			})
		});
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
			const state = projectState(entry);
			return {
				Name: entry.state === "ok" ? entry.config.name : "-",
				Type: entry.state === "ok" ? entry.config.type : "-",
				Path: entry.path,
				State: tools.i18n.text(state.key, { values: { detail: state.detail } })
			};
		}), { channel: "default", prefix: false });
	});
}
