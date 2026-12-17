import { cli } from "@app";
import { WorkspacesHelpers } from "@helpers";
import type { TextRef, WSCFinding, WSCObserveReporter, WSCSeveritySource, WSCWanted } from "@types";

export const WorkspacesCheckAction = () => {

	/**
	 * wsc ws check
	 *
	 * Checks the workspace of the target (from a workspace or one of its
	 * projects) against what WSC declares: observe path, never writes.
	 * Exit 1 when at least one finding is an error.
	 */
	cli.hooks().onModuleAction("workspaces", "check", async ({ tools, runtime, args }) => {

		// 1. Arguments → what to observe
		if (args.length > 0) {
			return tools.message.throw("workspaceCheckArgsInvalid", { values: { usage: "wsc ws check" } });
		}

		const target = runtime.app.data.target;
		if (target === undefined) {
			return tools.message.throw("unexpectedTarget");
		}

		// The referential read once for the target (workspace, or the workspace of a project).
		const referential = runtime.app.data.referential;
		if (referential === undefined) {
			return tools.message.throw("targetNotSupported", { values: { action: "ws check", target: target.target } });
		}

		// 2. Observe, rendering each phase as it goes
		const debug = async (texts: TextRef[]) => {
			for (const text of texts) {
				await tools.console.debug(tools.i18n.text(text.key, { values: text.values }));
			}
		};
		const trace = async (texts: TextRef[]) => {
			for (const text of texts) {
				await tools.console.trace(tools.i18n.text(text.key, { values: text.values }));
			}
		};
		const line = { channel: "default", prefix: false } as const;

		const gapText = (finding: WSCFinding) => {
			switch (finding.gap) {
				case "missing": return tools.i18n.text("checkGapMissing");
				case "wrongKind": return tools.i18n.text("checkGapWrongKind");
				case "contentDiffers": return tools.i18n.text("checkGapContentDiffers");
			}
		};
		const sourceText = (source: WSCSeveritySource) => {
			switch (source.from) {
				case "nature":
					return tools.i18n.text(source.versioned ? "checkSourceNatureVersioned" : "checkSourceNatureNotVersioned", { values: { nature: source.nature } });
				case "gap":
					return tools.i18n.text("checkSourceGap");
				case "rules":
					return tools.i18n.text("checkSourceRules", { values: { file: source.file } });
			}
		};
		const iconText = (finding: WSCFinding) => {
			switch (finding.severity) {
				case "error": return tools.i18n.text("checkIconError");
				case "warning": return tools.i18n.text("checkIconWarning");
				case "off": return tools.i18n.text("checkIconOff");
			}
		};

		let wanted: WSCWanted | undefined;
		const reporter: WSCObserveReporter = {
			referential: async (current, activation) => {
				await tools.console.debug(tools.i18n.text("runReferentialCurrent", {
					values: { name: current.workspace.config.name, file: current.workspace.file }
				}));
				await debug(WorkspacesHelpers.activationDebug(activation));
			},
			state: async (state) => trace(WorkspacesHelpers.stateTrace(state)),
			wanted: async (computed) => {
				wanted = computed;
				await trace(WorkspacesHelpers.wantedTrace(computed));
			},
			plan: async (plan) => {
				await trace(WorkspacesHelpers.planTrace(plan));
				const resources = wanted?.resources ?? [];
				await tools.console.info(tools.i18n.text("checkHeader", {
					values: { name: referential.workspace.config.name, root: plan.root, count: String(resources.length) }
				}));

				// One line per declared resource, paths aligned in one column.
				const width = Math.max(0, ...resources.map((resource) => resource.path.length));
				for (const resource of resources) {
					const path = resource.path.padEnd(width);
					const values = { path, kind: resource.kind, nature: resource.nature };
					if (plan.absentEmpty.includes(resource.path)) {
						await tools.console.info(tools.i18n.text("checkResourceAbsentEmpty", { values }), line);
						continue;
					}
					const finding = plan.findings.find((candidate) => candidate.path === resource.path);
					const devContent = resource.kind === "file" && resource.content.owner === "dev";
					await tools.console.info(finding === undefined
						? tools.i18n.text(devContent ? "checkResourceDevOk" : "checkResourceOk", { values })
						: tools.i18n.text("checkResourceFinding", {
							values: {
								icon: iconText(finding),
								path,
								kind: finding.kind,
								nature: finding.nature,
								gap: gapText(finding),
								severity: finding.severity,
								source: sourceText(finding.source),
								rule: finding.rule
							}
						}), line);
				}

				for (const path of plan.ignored) {
					await tools.console.debug(tools.i18n.text("checkIgnored", { values: { path } }));
				}
			}
		};

		const result = await runtime.app.engines.observe.run({ kind: "currentWorkspace", referential }, reporter);

		// 3. Result: exit 1 on at least one error
		switch (result.status) {
			case "refused": {
				switch (result.phase) {
					case "run":
						return tools.message.throw(result.event, { values: { detail: result.value } });
					case "plan":
						return tools.message.throw(result.event, { values: { path: result.path } });
				}
				return;
			}
			case "observed": {
				const count = (severity: WSCFinding["severity"]) =>
					String(result.plan.findings.filter((finding) => finding.severity === severity).length);
				const values = {
					name: result.referential.workspace.config.name,
					errors: count("error"),
					warnings: count("warning"),
					off: count("off")
				};
				if (values.errors !== "0") {
					return tools.message.throw("workspaceCheckFailed", { values });
				}
				await tools.console.info({ success: true, data: tools.i18n.text("checkDone", { values }) });
				return;
			}
		}
	});
}
