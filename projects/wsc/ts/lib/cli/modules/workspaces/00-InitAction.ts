import { cli } from "@app";
import { ReferentialHelpers, WorkspacesHelpers } from "@helpers";
import type { TextRef, WSCOperation, WSCReconcileReporter, WSCReferentialChange } from "@types";

export const WorkspacesInitAction = () => {

	/**
	 * wsc ws init [-n]
	 *
	 * The workspace is named after its directory (entry workspaceConfig#name:
	 * equalsDirName). Turns the arguments into a referential change (createWorkspace),
	 * lets RunManager reconcile, renders what it reports.
	 */
	cli.hooks().onModuleAction("workspaces", "init", async ({ tools, runtime, options, args }) => {

		// 1. Arguments → request
		if (args.length > 0) {
			return tools.message.throw("workspaceInitArgsInvalid", { values: { usage: "wsc ws init [-n|--dry-run]" } });
		}

		const requested = runtime.app.data.targetRequest;
		if (requested.target !== "[auto]" || requested.project !== "") {
			return tools.message.throw("workspaceInitTargetOption", {
				values: { target: requested.project === "" ? requested.target : `--project ${requested.project}` }
			});
		}

		const target = runtime.app.data.target;
		if (target === undefined) {
			return tools.message.throw("unexpectedTarget");
		}

		// The workspace or project the working directory already belongs to, if any.
		let enclosing: string | undefined;
		switch (target.target) {
			case "[global]": enclosing = undefined; break;
			case "[workspace]": enclosing = target.workspace; break;
			case "[project]": enclosing = target.workspace ?? target.project; break;
		}

		const change: WSCReferentialChange = {
			kind: "createWorkspace",
			root: runtime.app.data.cwd,
			enclosing
		};

		// 2. Reconcile, rendering each phase as it goes
		// Plan and apply lines: no level prefix, paths aligned in one column.
		const line = { channel: "default", prefix: false } as const;
		let width = 0;
		const operationText = (operation: WSCOperation) => {
			const path = operation.path.padEnd(width);
			switch (operation.kind) {
				case "createDirectory":
					return tools.i18n.text("planCreateDirectory", { values: { path } });
				case "writeFile":
					return tools.i18n.text(operation.change === "create" ? "planCreateFile" : "planUpdateFile", { values: { path } });
			}
		};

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

		let workspaceName = "";
		const reporter: WSCReconcileReporter = {
			referential: async (referential) => {
				workspaceName = referential.workspace.config.name;
				await tools.console.debug(tools.i18n.text("runReferentialNew", {
					values: { name: referential.workspace.config.name, root: referential.root }
				}));
			},
			activation: async (activation) => debug(WorkspacesHelpers.activationDebug(activation)),
			state: async (state) => trace(WorkspacesHelpers.stateTrace(state)),
			wanted: async (wanted) => trace(WorkspacesHelpers.wantedTrace(wanted)),
			plan: async (plan) => {
				await trace(WorkspacesHelpers.planTrace(plan));
				await tools.console.info(tools.i18n.text("planWorkspaceInit", { values: { name: workspaceName, root: plan.root } }));
				if (plan.operations.length === 0) {
					await tools.console.info(tools.i18n.text("planNothing"));
				}
				width = Math.max(0, ...plan.operations.map((operation) => operation.path.length));
				for (const operation of plan.operations) {
					await tools.console.info(operationText(operation), line);
				}
			},
			question: (plan) => tools.i18n.text("confirmPlan", { values: { count: String(plan.operations.length) } }),
			gate: async (gate) => {
				await tools.console.debug(tools.i18n.text("runGate", {
					values: {
						by: tools.i18n.text(gate.by === "yes" ? "runGateByYes" : "runGateByUser"),
						lock: tools.i18n.text("runLockMarker", { values: { path: gate.lock.path } })
					}
				}));
			},
			operation: async (result) => {
				await tools.console.info(result.ok
					? tools.i18n.text("applyDone", { values: { path: result.operation.path } })
					: tools.i18n.text("applyFailed", { values: { path: result.operation.path, detail: result.detail } }), line);
			}
		};

		const consoleSettings = runtime.app.console.getSettings();
		if (!consoleSettings.ok) {
			return tools.message.throw(consoleSettings.event);
		}

		const result = await runtime.app.engines.reconcile.run({
			change,
			settings: {
				dryRun: options["dry-run"] === true,
				yes: runtime.app.data.yes,
				quiet: consoleSettings.settings.quiet
			}
		}, reporter);

		// 3. Result
		switch (result.status) {
			case "refused": {
				switch (result.phase) {
					case "run":
						return tools.message.throw(result.event, { values: { detail: result.value } });
					case "referential": {
						if (result.event === "referentialTableInvalid") {
							const problem = ReferentialHelpers.tableProblemText(result.problem);
							return tools.message.throw(result.event, {
								values: { entry: result.entry, problem: tools.i18n.text(problem.key, { values: problem.values }) }
							});
						}
						const problem = ReferentialHelpers.problemText(result.problem);
						return tools.message.throw(result.event, {
							values: { value: result.value, problem: tools.i18n.text(problem.key, { values: problem.values }) }
						});
					}
					case "plan":
						return tools.message.throw(result.event, { values: { path: result.path } });
					case "gate":
						return tools.message.throw(result.event);
				}
				return;
			}
			case "dryRun": {
				await tools.console.info(tools.i18n.text("planDryRun"));
				return;
			}
			case "applied": {
				const { ledger } = result;
				if (ledger.failed !== undefined) {
					for (const operation of ledger.notAttempted) {
						await tools.console.info(tools.i18n.text("applyNotAttempted", { values: { path: operation.path } }), line);
					}
					return tools.message.throw("applyFailed", {
						values: {
							path: ledger.failed.operation.path,
							detail: ledger.failed.detail,
							done: String(ledger.done.length),
							notAttempted: String(ledger.notAttempted.length)
						}
					});
				}
				await tools.console.info({
					success: true,
					data: tools.i18n.text("workspaceInitDone", {
						values: {
							name: result.referential.workspace.config.name,
							root: result.referential.root,
							done: String(ledger.done.length)
						}
					})
				});
				return;
			}
		}
	});
}
