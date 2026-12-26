import { FsNodeProvider } from "@providers/FS";
import { PathNodeProvider } from "@providers/Path";
import type { DiagnosticsService } from "@services";

export interface ApplyManagerProvidersContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
}

export interface ApplyManagerServicesContext {
	diagnostics: DiagnosticsService;
}

export interface ApplyManagerContext {
	providers: ApplyManagerProvidersContext;
	services: ApplyManagerServicesContext;
}
