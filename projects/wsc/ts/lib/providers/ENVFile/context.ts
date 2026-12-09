import type { FsProvider } from "@providers/FS";
import type { PathProvider } from "@providers/Path";
import type { ValidatorProvider } from "@providers/Validator";

export interface ENVProviderContext {
	fs: FsProvider;
	path: PathProvider;
	validator: ValidatorProvider;
}

export interface ENVContext {
	providers: ENVProviderContext;
}
