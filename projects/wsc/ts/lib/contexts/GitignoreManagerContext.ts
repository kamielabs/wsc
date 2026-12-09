import { FsNodeProvider } from "@providers/FS";

export interface GitignoreManagerProvidersContext {
	fs: FsNodeProvider;
}

export interface GitignoreManagerContext {
	providers: GitignoreManagerProvidersContext;
}
