import type { FsProvider } from "@providers/FS";
import type { PathProvider } from "@providers/Path";

export interface LogFileProviderContext {
	fs: FsProvider;
	path: PathProvider;
}

export interface LogFileContext {
	providers: LogFileProviderContext;
}
