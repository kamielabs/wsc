import { FsNodeProvider } from "@providers/FS";
import { PackageManagerProvider } from "@providers/PackageManager";
import { PathNodeProvider } from "@providers/Path";
import { ToolProviders } from "@providers/Tool";

export interface ToolchainManagerProvidersContext {
	/** Writes the tool configuration files at the workspace root. */
	fs: FsNodeProvider;
	/** Reads and runs the package scripts. */
	packageManager: PackageManagerProvider;
	path: PathNodeProvider;
	/** One provider per known tool. */
	tools: ToolProviders;
}

export interface ToolchainManagerContext {
	providers: ToolchainManagerProvidersContext;
}
