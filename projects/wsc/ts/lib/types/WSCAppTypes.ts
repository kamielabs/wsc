import { ConsoleManager, GlobalConfigManager, TargetManager } from "@managers"
import { ConsoleManagerSettings, GlobalConfigEntries, WSCTarget } from "@types"

export type WSCAppType = {
	console: ConsoleManager;
	config: {
		global: GlobalConfigManager;
	};
	targets: TargetManager;
	data: {
		target?: WSCTarget;
		config: {
			globalFile: string;
			global: GlobalConfigEntries;
			console: Required<ConsoleManagerSettings>;
		}
	}
}
