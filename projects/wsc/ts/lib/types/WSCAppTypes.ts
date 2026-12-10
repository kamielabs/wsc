import { ConsoleManager, GlobalConfigManager, LoggerManager, TargetManager, WorkspacesManager } from "@managers"
import { ConsoleManagerSettings, GlobalConfigEntries, LoggerManagerSettings, WSCTarget } from "@types"

export type WSCAppType = {
	console: ConsoleManager;
	logger: LoggerManager;
	config: {
		global: GlobalConfigManager;
	};
	workspaces: WorkspacesManager;
	targets: TargetManager;
	data: {
		/**
		 * Directory WSC considers as its working directory:
		 * the sandbox path when sandboxed, the process cwd otherwise.
		 */
		cwd: string;
		/**
		 * Sandbox root when sandboxed: never exceeded by WSC.
		 */
		sandbox?: string | undefined;
		target?: WSCTarget;
		config: {
			globalFile: string;
			global: GlobalConfigEntries;
			console: Required<ConsoleManagerSettings>;
			log: Required<LoggerManagerSettings>;
		}
	}
}
