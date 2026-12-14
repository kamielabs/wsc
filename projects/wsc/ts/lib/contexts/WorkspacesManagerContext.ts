import { ProjectsManager, RulesManager, ToolchainManager, VersionControlManager } from "@managers";
import { FsNodeProvider } from "@providers/FS"
import { JSONFileNodeProvider } from "@providers/JSONFile";
import { PackageManagerProvider } from "@providers/PackageManager";
import { PathNodeProvider } from "@providers/Path";
import { SystemProvider } from "@providers/System";
import { ValidatorProvider } from "@providers/Validator";

export interface WorkspacesManagerProvidersContext {
	fs: FsNodeProvider;
	path: PathNodeProvider;
	system: SystemProvider;
	json: JSONFileNodeProvider;
	packageManager: PackageManagerProvider;
	validator: ValidatorProvider;
}

export interface WorkspacesManagerManagersContext {
	/** Child: projects of the workspace (checked by check()). */
	projects: ProjectsManager;
	/** Child: toolchain setup and scripts of the projects (checked by check()). */
	toolchain: ToolchainManager;
	versionControl: VersionControlManager;
	/** Rules of the workspace (overrides checked by load()). */
	rules: RulesManager;
}

export interface WorkspacesManagerContext {
	providers: WorkspacesManagerProvidersContext;
	managers: WorkspacesManagerManagersContext;
}
