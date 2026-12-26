import type { TextRef, WSCActivation, WSCPlan, WSCState, WSCWanted } from "@types";

/**
 * Helpers of the workspaces actions (init, check).
 *
 * Texts of the run phases (TextRef), each action renders them with
 * tools.i18n.text, at the level the method name says:
 * - debug: one line per decision WSC takes (who is active),
 * - trace: everything a phase read or produced (each probe, each wanted resource, the plan counts).
 */
export class WorkspacesHelpers {
	private constructor() { }

	/** debug: which tables are active, how many directories and files the next phases look for. */
	public static activationDebug(activation: WSCActivation): TextRef[] {
		return [{
			key: "runActivation",
			values: { declarers: activation.declarers.join(", "), count: String(activation.entries.length) }
		}];
	}

	/** trace: what the root holds, then each probed resource: found (and its kind) or missing. */
	public static stateTrace(state: WSCState): TextRef[] {
		return [
			state.rootEntries.length === 0
				? { key: "runStateNoEntry", values: { root: state.root } }
				: { key: "runState", values: { root: state.root, count: String(state.rootEntries.length), entries: state.rootEntries.join(", ") } },
			...state.resources.map((resource): TextRef => resource.found
				? { key: "runStateProbeFound", values: { path: resource.path, kind: resource.kind } }
				: { key: "runStateProbeMissing", values: { path: resource.path } })
		];
	}

	/** trace: each wanted resource: its entry, kind, nature, what its absence means, its checks with their severity, who declares it. */
	public static wantedTrace(wanted: WSCWanted): TextRef[] {
		return [
			{ key: "runWanted", values: { count: String(wanted.resources.length) } },
			...wanted.resources.map((resource): TextRef => ({
				key: "runWantedResource",
				values: { path: resource.path, rule: resource.rule, kind: resource.kind, nature: resource.nature, whenAbsent: resource.whenAbsent, checks: resource.check.map((check) => `${check.kind} (${check.severity})`).join(", "), declarer: resource.declarer }
			}))
		];
	}

	/** trace: what the plan holds (counts), then each absent resource that counts as empty. */
	public static planTrace(plan: Extract<WSCPlan, { ok: true }>): TextRef[] {
		return [
			{
				key: "runPlan",
				values: {
					findings: String(plan.findings.length),
					operations: String(plan.operations.length),
					absentEmpty: String(plan.absentEmpty.length),
					ignored: String(plan.ignored.length)
				}
			},
			...plan.absentEmpty.map((path): TextRef => ({ key: "runPlanAbsentEmpty", values: { path } }))
		];
	}
}
