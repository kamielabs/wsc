import type { WSCRunPath, WSCRunPhase, WSCTextKey } from "@types";

/**
 * The run paths: for each one, its phases in their only allowed order.
 * One phase = one manager (ReferentialManager, ActivationManager, StateManager...).
 * Like Core's runtime transitions table, RunManager refuses any other order.
 *
 * - reconcile: every writing command (ws init, later pj init, pj add...).
 * - observe: the same reconciliation without gate nor apply (ws check, list).
 */
export const RunPaths = {
	reconcile: ["referential", "activation", "state", "wanted", "plan", "gate", "apply"],
	observe: ["referential", "activation", "state", "wanted", "plan"]
} as const satisfies Record<WSCRunPath, readonly WSCRunPhase[]>;

/**
 * The text that opens each phase in debug: what the phase is about.
 */
export const RunPhaseTexts = {
	referential: "phaseReferential",
	activation: "phaseActivation",
	state: "phaseState",
	wanted: "phaseWanted",
	plan: "phasePlan",
	gate: "phaseGate",
	apply: "phaseApply"
} as const satisfies Record<WSCRunPhase, WSCTextKey>;
