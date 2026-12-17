import type { RunManager } from "@managers";

export interface ObserveEngineManagersContext {
	run: RunManager;
}

export interface ObserveEngineContext {
	managers: ObserveEngineManagersContext;
}
