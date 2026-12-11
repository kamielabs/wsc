import { FsNodeProvider } from "@providers/FS";
import { JSONFileNodeProvider } from "@providers/JSONFile";
import { PathNodeProvider } from "@providers/Path";
import { ProcessNodeProvider } from "@providers/Process";

export interface PackageManagerProvidersContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
	/** Reads the package manifests (package.json). */
	json: JSONFileNodeProvider;
	/** Runs the package manager itself (scripts). */
	process: ProcessNodeProvider;
}

export interface PackageManagerContext {
	providers: PackageManagerProvidersContext;
}
