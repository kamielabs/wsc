import { FsNodeProvider } from "@providers/FS";
import { PathNodeProvider } from "@providers/Path";

export interface ApplyManagerProvidersContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
}

export interface ApplyManagerContext {
	providers: ApplyManagerProvidersContext;
}
