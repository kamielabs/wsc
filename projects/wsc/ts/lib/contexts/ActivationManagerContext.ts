import type { DiagnosticsService } from "@services";

export interface ActivationManagerServicesContext {
	diagnostics: DiagnosticsService;
}

export interface ActivationManagerContext {
	services: ActivationManagerServicesContext;
}
