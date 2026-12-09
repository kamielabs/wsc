import { GitignoreManager } from "@managers";
import { FsNodeProvider } from "@providers/FS"
import { JSONFileNodeProvider } from "@providers/JSONFile";
import { PackageManagerProvider } from "@providers/PackageManager";
import { PathNodeProvider } from "@providers/Path";

export interface WorkspacesManagerProvidersContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
	json: JSONFileNodeProvider;
	packageManager: PackageManagerProvider;
}

export interface WorkspacesManagerManagersContext {
	gitignore: GitignoreManager;
}

export interface WorkspacesManagerContext {
	providers: WorkspacesManagerProvidersContext;
	managers: WorkspacesManagerManagersContext;
}
