import { ENVFileNodeProvider } from "@providers/ENVFile";


export interface GlobalConfigManagerProvidersContext {
	env: ENVFileNodeProvider;
}

export interface GlobalConfigManagerContext {
	providers: GlobalConfigManagerProvidersContext;
}
