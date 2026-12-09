import { FsNodeProvider } from "@providers/FS";
import { PathNodeProvider } from "@providers/Path";

export interface TargetManagerProvidersContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
}

export interface TargetManagerContext {
	providers: TargetManagerProvidersContext;
}
