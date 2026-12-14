import { ToolchainManager } from "@managers";
import { JSONFileNodeProvider } from "@providers/JSONFile";
import { PathNodeProvider } from "@providers/Path";
import { ValidatorProvider } from "@providers/Validator";

export interface RulesManagerProvidersContext {
	path: PathNodeProvider;
	/** Writes the overrides in `.ws/wsc.json`. */
	json: JSONFileNodeProvider;
	validator: ValidatorProvider;
}

export interface RulesManagerManagersContext {
	/** Rules of the toolchain (tools, scripts, manifest fields of each language). */
	toolchain: ToolchainManager;
}

export interface RulesManagerContext {
	providers: RulesManagerProvidersContext;
	managers: RulesManagerManagersContext;
}
