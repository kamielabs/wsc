import { GlobalConfigManagerContext } from "@contexts";
import { ConsoleManager, GlobalConfigManager, TargetManager } from "@managers";
import { ENVFileNodeProvider } from "@providers/ENVFile";
import { FsNodeProvider } from "@providers/FS";
import { PathNodeProvider } from "@providers/Path";
import { ConsoleManagerSettings, WSCAppType } from "@types";

const fs = FsNodeProvider.create();
const path = PathNodeProvider.create();

const console = ConsoleManager.create();

const env = ENVFileNodeProvider.create({
	providers: {
		fs,
		path,
	},
});

const globalCfgMgrCtx: GlobalConfigManagerContext = {
	console,
	providers: {
		env
	}
}



export const WSCApp: WSCAppType = {
	console,
	config: {
		global: GlobalConfigManager.create(globalCfgMgrCtx)
	},
	targets: TargetManager.create({
		providers: {
			fs
		}
	}),
	data: {
		cwd: '',
		config: {
			globalFile: '',
			global: [],
			console: {} as Required<ConsoleManagerSettings>
		}
	}
}
