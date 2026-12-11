import { FsNodeProvider } from "@providers/FS";
import { JSONFileNodeProvider } from "@providers/JSONFile";
import { PathNodeProvider } from "@providers/Path";

export interface PackageManagerProvidersContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
	/** Reads the package manifests (package.json). */
	json: JSONFileNodeProvider;
}

export interface PackageManagerContext {
	providers: PackageManagerProvidersContext;
}
