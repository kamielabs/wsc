import type { PromptProvider } from "@providers/Prompt";

export interface GateManagerProvidersContext {
	prompt: PromptProvider;
}

export interface GateManagerContext {
	providers: GateManagerProvidersContext;
}
