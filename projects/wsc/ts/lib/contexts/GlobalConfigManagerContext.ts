import { ENVFileNodeProvider } from "@providers/ENVFile";
import { ValidatorProvider } from "@providers/Validator";


export interface GlobalConfigManagerProvidersContext {
	env: ENVFileNodeProvider;
	validator: ValidatorProvider;
}

export interface GlobalConfigManagerContext {
	providers: GlobalConfigManagerProvidersContext;
}
