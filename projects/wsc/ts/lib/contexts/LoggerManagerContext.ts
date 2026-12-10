import type { LogFileProvider } from "@providers/LogFile";
import type { LoggerManagerSettings } from "@types";

export interface LoggerManagerProvidersContext {
	logFile: LogFileProvider;
}

export interface LoggerManagerContext {
	providers: LoggerManagerProvidersContext;
	settings?: LoggerManagerSettings;
}
