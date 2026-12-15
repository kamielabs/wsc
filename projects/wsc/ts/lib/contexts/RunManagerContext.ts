import type { ApplyManager, GateManager, PlanManager, ReferentialManager, StateManager, WantedManager } from "@managers";
import type { ActivationService } from "@services";

/**
 * The phase managers, in the order RunManager runs them.
 */
export interface RunManagerManagersContext {
	referential: ReferentialManager;
	state: StateManager;
	wanted: WantedManager;
	plan: PlanManager;
	gate: GateManager;
	apply: ApplyManager;
}

export interface RunManagerServicesContext {
	activation: ActivationService;
}

export interface RunManagerContext {
	managers: RunManagerManagersContext;
	services: RunManagerServicesContext;
}
