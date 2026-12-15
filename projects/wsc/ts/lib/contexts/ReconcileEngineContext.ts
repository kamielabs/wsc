import type { RunManager } from "@managers";

export interface ReconcileEngineManagersContext {
	run: RunManager;
}

export interface ReconcileEngineContext {
	managers: ReconcileEngineManagersContext;
}
