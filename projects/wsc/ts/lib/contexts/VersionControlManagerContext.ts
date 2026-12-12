import { ProjectsManager, ToolchainManager } from "@managers";
import { FsNodeProvider } from "@providers/FS";
import { JSONFileNodeProvider } from "@providers/JSONFile";
import { PackageManagerProvider } from "@providers/PackageManager";
import { PathNodeProvider } from "@providers/Path";
import { ValidatorProvider } from "@providers/Validator";
import { VersionControlProvider } from "@providers/VersionControl";

export interface VersionControlManagerProvidersContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
	json: JSONFileNodeProvider;
	/** Its builtin exclusions are part of the workspace root ones. */
	packageManager: PackageManagerProvider;
	validator: ValidatorProvider;
	versionControl: VersionControlProvider;
}

export interface VersionControlManagerManagersContext {
	/** Project types in use in the workspace. */
	projects: ProjectsManager;
	/** Exclusions the tools of those project types need. */
	toolchain: ToolchainManager;
}

export interface VersionControlManagerContext {
	providers: VersionControlManagerProvidersContext;
	managers: VersionControlManagerManagersContext;
}
