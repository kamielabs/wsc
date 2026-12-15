import type { WSCRunPath, WSCRunPhase } from "@types";

/**
 * The run paths: for each one, its phases in their only allowed order.
 * Like Core's runtime transitions table, RunManager refuses any other order.
 *
 * - reconcile: every writing command (ws init, later pj init, pj add...).
 * - observe: the same reconciliation without gate nor apply (ws check, list).
 */
export const RunPaths = {
	reconcile: ["referential", "state", "wanted", "plan", "gate", "apply"],
	observe: ["referential", "state", "wanted", "plan"]
} as const satisfies Record<WSCRunPath, readonly WSCRunPhase[]>;
