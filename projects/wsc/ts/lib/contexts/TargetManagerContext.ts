import { FsNodeProvider } from "@providers/FS";
import { PathNodeProvider } from "@providers/Path";
import { SystemNodeProvider } from "@providers/System";
import type { DiagnosticsService } from "@services";

export interface TargetManagerProvidersContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
	system: SystemNodeProvider;
}

export interface TargetManagerServicesContext {
	diagnostics: DiagnosticsService;
}

export interface TargetManagerContext {
	providers: TargetManagerProvidersContext;
	services: TargetManagerServicesContext;
}
