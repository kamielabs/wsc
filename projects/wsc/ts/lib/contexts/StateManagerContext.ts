import { FsNodeProvider } from "@providers/FS";
import { PathNodeProvider } from "@providers/Path";
import type { DiagnosticsService } from "@services";

export interface StateManagerProvidersContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
}

export interface StateManagerServicesContext {
	diagnostics: DiagnosticsService;
}

export interface StateManagerContext {
	providers: StateManagerProvidersContext;
	services: StateManagerServicesContext;
}
