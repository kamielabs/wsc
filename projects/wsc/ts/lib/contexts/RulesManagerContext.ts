import { ToolchainManager } from "@managers";

export interface RulesManagerManagersContext {
	/** Rules of the toolchain (tools, scripts, manifest fields of each language). */
	toolchain: ToolchainManager;
}

export interface RulesManagerContext {
	managers: RulesManagerManagersContext;
}
