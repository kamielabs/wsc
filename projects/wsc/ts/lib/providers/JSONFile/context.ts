import { FsNodeProvider } from "@providers/FS";
import { PathNodeProvider } from "@providers/Path";
import { ValidatorProvider } from "@providers/Validator";

export interface JSONProviderContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
	validator: ValidatorProvider;
};

export interface JSONContext {
	providers: JSONProviderContext;
};
