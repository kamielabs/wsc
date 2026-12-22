import type { LogFileProvider } from "@providers/LogFile";

export interface LoggerManagerProvidersContext {
	logFile: LogFileProvider;
}

export interface LoggerManagerContext {
	providers: LoggerManagerProvidersContext;
}
