import { PathNodeProvider } from "@providers/Path";
import { SystemNodeProvider } from "@providers/System";
import type { DiagnosticsService } from "@services";

export interface PlanManagerProvidersContext {
	path: PathNodeProvider;
	system: SystemNodeProvider;
}

export interface PlanManagerServicesContext {
	diagnostics: DiagnosticsService;
}

export interface PlanManagerContext {
	providers: PlanManagerProvidersContext;
	services: PlanManagerServicesContext;
}
