import { PackageManagerProvider } from "@providers/PackageManager";
import { PathNodeProvider } from "@providers/Path";
import { ToolProviders } from "@providers/Tool";

export interface ToolchainManagerProvidersContext {
	/** Reads and runs the package scripts. */
	packageManager: PackageManagerProvider;
	path: PathNodeProvider;
	/** One provider per known tool. */
	tools: ToolProviders;
}

export interface ToolchainManagerContext {
	providers: ToolchainManagerProvidersContext;
}
