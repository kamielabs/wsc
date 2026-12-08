import { FsNodeProvider } from "@providers/FS"
import { JSONFileNodeProvider } from "@providers/JSONFile";

export interface WorkspacesManagerProvidersContext {
	fs: FsNodeProvider;
	json: JSONFileNodeProvider
}

export interface WorkspacesManagerContext {
	providers: WorkspacesManagerProvidersContext
}
