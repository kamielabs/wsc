import { ConsoleManager, GlobalConfigManager, LoggerManager, ReferentialManager, TargetManager } from "@managers"
import type { PromptProvider } from "@providers/Prompt"
import { ConsoleManagerSettings, GlobalConfigEntries, GlobalConfigFailure, LoggerManagerSettings, ReferentialFailure, WSCReferential, WSCTarget } from "@types"

export type WSCAppType = {
	console: ConsoleManager;
	logger: LoggerManager;
	/**
	 * Terminal prompt, used only through the confirmChange helper.
	 */
	prompt: PromptProvider;
	config: {
		global: GlobalConfigManager;
	};
	targets: TargetManager;
	referential: ReferentialManager;
	data: {
		/**
		 * Directory WSC considers as its working directory:
		 * the sandbox path when sandboxed, the process cwd otherwise.
		 */
		cwd: string;
		target?: WSCTarget;
		/**
		 * Referential of the target workspace, read once after the target
		 * (workspace or project target only). Frozen for the following phases.
		 */
		referential?: WSCReferential | undefined;
		/**
		 * Referential read failure, when invalid: kept, thrown by the
		 * before-action guard (help and version still run).
		 */
		referentialInvalid?: ReferentialFailure | undefined;
		/**
		 * --yes global (script mode): every change is confirmed without asking.
		 */
		yes: boolean;
		config: {
			globalFile: string;
			global: GlobalConfigEntries;
			/**
			 * Validation failure of the global configuration, when invalid.
			 */
			invalid?: GlobalConfigFailure | undefined;
			console: Required<ConsoleManagerSettings>;
			log: Required<LoggerManagerSettings>;
		}
	}
}
