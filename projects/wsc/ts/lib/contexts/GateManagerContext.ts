import type { PromptProvider } from "@providers/Prompt";
import type { DiagnosticsService } from "@services";

export interface GateManagerProvidersContext {
	prompt: PromptProvider;
}

export interface GateManagerServicesContext {
	diagnostics: DiagnosticsService;
}

export interface GateManagerContext {
	providers: GateManagerProvidersContext;
	services: GateManagerServicesContext;
}
