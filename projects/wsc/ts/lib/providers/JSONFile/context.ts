import { FsNodeProvider } from "@providers/FS";
import { PathNodeProvider } from "@providers/Path";

export interface JSONProviderContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
};

export interface JSONContext {
	providers: JSONProviderContext;
};
