import { ConsoleManager, GlobalConfigManager, TargetManager } from "@managers"
import { ConsoleManagerSettings, GlobalConfigEntries, WSCTarget } from "@types"

export type WSCAppType = {
	console: ConsoleManager;
	config: {
		global: GlobalConfigManager;
	};
	targets: TargetManager;
	data: {
		/**
		 * Directory WSC considers as its working directory:
		 * the sandbox path when sandboxed, the process cwd otherwise.
		 */
		cwd: string;
		target?: WSCTarget;
		config: {
			globalFile: string;
			global: GlobalConfigEntries;
			console: Required<ConsoleManagerSettings>;
		}
	}
}
