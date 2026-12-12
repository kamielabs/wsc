import { ConsoleManager, GlobalConfigManager, LoggerManager, ProjectsManager, RulesManager, TargetManager, ToolchainManager, VersionControlManager, WorkspacesManager } from "@managers"
import type { PromptProvider } from "@providers/Prompt"
import { ConsoleManagerSettings, GlobalConfigEntries, GlobalConfigFailure, LoggerManagerSettings, WSCTarget } from "@types"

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
	workspaces: WorkspacesManager;
	/**
	 * Version control of the workspace (`wsc vcs`).
	 */
	vcs: VersionControlManager;
	/**
	 * Projects of the workspace (`wsc projects`).
	 */
	projects: ProjectsManager;
	/**
	 * Toolchain capabilities of the projects (`wsc lint`, ...).
	 */
	toolchain: ToolchainManager;
	/**
	 * Rules WSC guarantees on the standard files of the workspace (`wsc rules`).
	 */
	rules: RulesManager;
	targets: TargetManager;
	data: {
		/**
		 * Directory WSC considers as its working directory:
		 * the sandbox path when sandboxed, the process cwd otherwise.
		 */
		cwd: string;
		target?: WSCTarget;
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
