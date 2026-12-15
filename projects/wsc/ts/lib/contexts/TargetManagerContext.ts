import { FsNodeProvider } from "@providers/FS";
import { PathNodeProvider } from "@providers/Path";
import { SystemNodeProvider } from "@providers/System";

export interface TargetManagerProvidersContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
	system: SystemNodeProvider;
}

export interface TargetManagerContext {
	providers: TargetManagerProvidersContext;
}
