import { cli } from "@app";
import { targetWorkspace } from "@helpers";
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
