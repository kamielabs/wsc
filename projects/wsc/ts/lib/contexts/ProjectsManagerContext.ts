import { FsNodeProvider } from "@providers/FS";
import { JSONFileNodeProvider } from "@providers/JSONFile";
import { PathNodeProvider } from "@providers/Path";
import { ValidatorProvider } from "@providers/Validator";

export interface ProjectsManagerProvidersContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
	json: JSONFileNodeProvider;
	validator: ValidatorProvider;
}

export interface ProjectsManagerContext {
	providers: ProjectsManagerProvidersContext;
}
