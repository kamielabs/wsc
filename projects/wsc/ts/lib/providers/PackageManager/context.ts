import { FsNodeProvider } from "@providers/FS";
import { PathNodeProvider } from "@providers/Path";

export interface PackageManagerProvidersContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
}

export interface PackageManagerContext {
	providers: PackageManagerProvidersContext;
}
