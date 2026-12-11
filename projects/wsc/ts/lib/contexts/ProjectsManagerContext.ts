import { FsNodeProvider } from "@providers/FS";
import { JSONFileNodeProvider } from "@providers/JSONFile";
import { PackageManagerProvider } from "@providers/PackageManager";
import { PathNodeProvider } from "@providers/Path";
import { ValidatorProvider } from "@providers/Validator";

export interface ProjectsManagerProvidersContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
	json: JSONFileNodeProvider;
	/** Writes the package manifest of a new project. */
	packageManager: PackageManagerProvider;
	validator: ValidatorProvider;
}

export interface ProjectsManagerContext {
	providers: ProjectsManagerProvidersContext;
}
