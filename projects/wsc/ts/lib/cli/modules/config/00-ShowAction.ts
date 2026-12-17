import { cli } from "@app";
import { ConfigHelpers } from "@helpers";
import type { ConfigRow } from "@types";

export const ConfigShowAction = () => {

	/**
	 * wsc config show [setting]
	 *
	 * - [global]: the global configuration file (settings, env variables, persisted values),
	 * - [workspace] / [project]: the referential read for the target, one row
	 *   per key with where its value comes from (ConfigHelpers builds the rows).
	 * [setting] keeps the row of that key only.
	 */
	cli.hooks().onModuleAction(
		"config",
		"show",
		async ({ runtime, tools, args }) => {

			const target = runtime.app.data.target;
			if (target === undefined) {
				return tools.message.throw("unexpectedTarget");
			}

			const name = args[0];

			switch (target.target) {

				case "[global]": {

					await tools.console.debug(tools.i18n.text("configTargetGlobal"));
					const file = tools.paths.resolve(runtime.app.data.config.globalFile);
					const entries = runtime.app.data.config.global;

					if (name === undefined) {
						const rows = runtime.app.config.global.show(file, entries);
						if (!Array.isArray(rows)) return;

						await tools.console.info(rows.map((entry) => ({
							Key: entry.key,
							"Environment Variable": entry.env,
							Persisted: String(entry.file ?? ""),
						})), { channel: "default", prefix: false });
						return;
					}

					const entry = runtime.app.config.global.show(file, entries, name);
					if (entry === undefined || Array.isArray(entry)) {
						return tools.message.throw("globalConfigSettingNotFound", {
							values: { name }
						});
					}

					await tools.console.info(entry, { channel: "default", prefix: false });
					return;
				}

				case "[workspace]":
				case "[project]": {
					// The referential read once for the target; none for a project outside any workspace.
					const referential = runtime.app.data.referential;
					if (referential === undefined) {
						return tools.message.throw("targetNotSupported", { values: { action: "config show", target: target.target } });
					}

					let rows: ConfigRow[];
					if (target.target === "[workspace]") {
						await tools.console.debug(tools.i18n.text("configTargetWorkspace", { values: { name: referential.workspace.config.name } }));
						rows = ConfigHelpers.workspaceRows(referential);
					} else {
						const project = referential.projects.find((candidate) => candidate.path === target.project);
						if (project === undefined) {
							return tools.message.throw("unexpectedTarget");
						}
						await tools.console.debug(tools.i18n.text("configTargetProject", { values: { name: project.name } }));
						rows = ConfigHelpers.projectRows(referential, project);
					}

					const shown = name === undefined ? rows : rows.filter((row) => row.key === name);
					if (shown.length === 0) {
						return tools.message.throw("configKeyNotFound", { values: { key: name ?? "", target: target.target } });
					}

					const none = tools.i18n.text("configValueNone");
					const columns = {
						key: tools.i18n.text("configColumnKey"),
						value: tools.i18n.text("configColumnValue"),
						source: tools.i18n.text("configColumnSource")
					};
					await tools.console.info(shown.map((row) => ({
						[columns.key]: row.key,
						[columns.value]: row.value.length === 0 ? none : row.value.join(", "),
						[columns.source]: tools.i18n.text(row.source.key, { values: row.source.values })
					})), { channel: "default", prefix: false });
					return;
				}
			}
		}
	);
}
