import { ConsoleManager } from "@managers";
import { ENVFileNodeProvider } from "@providers/ENVFile";


export interface GlobalConfigManagerProvidersContext {
	env: ENVFileNodeProvider;
}

export interface GlobalConfigManagerContext {
	console: ConsoleManager;
	providers: GlobalConfigManagerProvidersContext;
}
