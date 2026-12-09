import { GlobalConfigManagerContext } from "@contexts";
import { ConsoleDefaultSettings } from "@data";
import { ConsoleManager, GlobalConfigManager, TargetManager, VersionControlManager, WorkspacesManager } from "@managers";
import { ENVFileNodeProvider } from "@providers/ENVFile";
import { FsNodeProvider } from "@providers/FS";
import { JSONFileNodeProvider } from "@providers/JSONFile";
import { PnpmProvider } from "@providers/PackageManager";
import { PathNodeProvider } from "@providers/Path";
import { SystemNodeProvider } from "@providers/System";
import { ZodValidatorProvider } from "@providers/Validator";
import { GitProvider } from "@providers/VersionControl";
import { WSCAppType } from "@types";

const fs = FsNodeProvider.create();
const path = PathNodeProvider.create();
const validator = ZodValidatorProvider.create();
const system = SystemNodeProvider.create();

const console = ConsoleManager.create();

const env = ENVFileNodeProvider.create({
	providers: {
		fs,
		path,
		validator,
	},
});

const json = JSONFileNodeProvider.create({
	providers: {
		fs,
		path,
		validator,
	},
});

const packageManager = PnpmProvider.create({
	providers: {
		fs,
		path,
	},
});

const versionControl = VersionControlManager.create({
	providers: {
		fs,
		path,
		versionControl: GitProvider.create(),
	},
});

const globalCfgMgrCtx: GlobalConfigManagerContext = {
	providers: {
		env,
		validator
	}
}



export const WSCApp: WSCAppType = {
	console,
	config: {
		global: GlobalConfigManager.create(globalCfgMgrCtx)
	},
	workspaces: WorkspacesManager.create({
		providers: {
			fs,
			path,
			json,
			packageManager,
			system,
			validator
		},
		managers: {
			versionControl
		}
	}),
	targets: TargetManager.create({
		providers: {
			fs,
			path
		}
	}),
	data: {
		cwd: '',
		config: {
			globalFile: '',
			global: [],
			console: { ...ConsoleDefaultSettings }
		}
	}
}
