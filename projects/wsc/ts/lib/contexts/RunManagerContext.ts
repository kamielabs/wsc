import type { ActivationManager, ApplyManager, GateManager, PlanManager, ReferentialManager, StateManager, WantedManager } from "@managers";
import type { DiagnosticsService } from "@services";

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

export interface RunManagerServicesContext {
	diagnostics: DiagnosticsService;
}

export interface RunManagerContext {
	managers: RunManagerManagersContext;
	services: RunManagerServicesContext;
}
