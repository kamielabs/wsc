import type { FsProvider } from "@providers/FS";
import type { PathProvider } from "@providers/Path";

export interface ENVProviderContext {
	fs: FsProvider;
	path: PathProvider;
}

export interface ENVContext {
	providers: ENVProviderContext;
}
