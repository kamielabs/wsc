import type { ActivationManager, ApplyManager, GateManager, PlanManager, ReferentialManager, StateManager, WantedManager } from "@managers";

/**
 * The phase managers, in the order RunManager runs them.
 */
export interface RunManagerManagersContext {
	referential: ReferentialManager;
	activation: ActivationManager;
	state: StateManager;
	wanted: WantedManager;
	plan: PlanManager;
	gate: GateManager;
	apply: ApplyManager;
}

export interface RunManagerContext {
	managers: RunManagerManagersContext;
}
