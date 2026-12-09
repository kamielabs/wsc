import { FsNodeProvider } from "@providers/FS";

export interface TargetManagerProvidersContext {
	fs: FsNodeProvider;
}

export interface TargetManagerContext {
	providers: TargetManagerProvidersContext;
}
