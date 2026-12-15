import { PathNodeProvider } from "@providers/Path";
import { SystemNodeProvider } from "@providers/System";

export interface PlanManagerProvidersContext {
	path: PathNodeProvider;
	system: SystemNodeProvider;
}

export interface PlanManagerContext {
	providers: PlanManagerProvidersContext;
}
