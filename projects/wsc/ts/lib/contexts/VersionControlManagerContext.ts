import { FsNodeProvider } from "@providers/FS";
import { PathNodeProvider } from "@providers/Path";
import { VersionControlProvider } from "@providers/VersionControl";

export interface VersionControlManagerProvidersContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
	versionControl: VersionControlProvider;
}

export interface VersionControlManagerContext {
	providers: VersionControlManagerProvidersContext;
}
