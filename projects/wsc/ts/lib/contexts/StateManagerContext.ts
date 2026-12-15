import { FsNodeProvider } from "@providers/FS";
import { PathNodeProvider } from "@providers/Path";

export interface StateManagerProvidersContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
}

export interface StateManagerContext {
	providers: StateManagerProvidersContext;
}
