import type { DiagnosticsService } from "@services";

export interface WantedManagerServicesContext {
	diagnostics: DiagnosticsService;
}

export interface WantedManagerContext {
	services: WantedManagerServicesContext;
}
