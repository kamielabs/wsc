import { GlobalConfigManagerContext } from "@contexts";
import { ConsoleDefaultSettings, LoggerDefaultSettings } from "@data";
import {
	ConsoleManager,
	GlobalConfigManager,
	LoggerManager,
	ReferentialManager,
	TargetManager
} from "@managers";
import { ENVFileNodeProvider } from "@providers/ENVFile";
import { FsNodeProvider } from "@providers/FS";
import { JSONFileNodeProvider } from "@providers/JSONFile";
import { LogFileNodeProvider } from "@providers/LogFile";
import { PromptNodeProvider } from "@providers/Prompt";
import { PathNodeProvider } from "@providers/Path";
import { SystemNodeProvider } from "@providers/System";
import { ZodValidatorProvider } from "@providers/Validator";
import { WSCAppType } from "@types";

const fs = FsNodeProvider.create();
const path = PathNodeProvider.create();
const validator = ZodValidatorProvider.create();

const json = JSONFileNodeProvider.create({
	providers: {
		fs,
		path,
		validator,
	},
});

const console = ConsoleManager.create();

const logger = LoggerManager.create({
	providers: {
		logFile: LogFileNodeProvider.create({
			providers: {
				fs,
				path,
			},
		}),
	},
});

const env = ENVFileNodeProvider.create({
	providers: {
		fs,
		path,
		validator,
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
	logger,
	prompt: PromptNodeProvider.create(),
	config: {
		global: GlobalConfigManager.create(globalCfgMgrCtx)
	},
	targets: TargetManager.create({
		providers: {
			fs,
			path,
			system: SystemNodeProvider.create()
		}
	}),
	referential: ReferentialManager.create({
		providers: {
			fs,
			path,
			json,
			validator
		}
	}),
	data: {
		cwd: '',
		yes: false,
		config: {
			globalFile: '',
			global: [],
			console: { ...ConsoleDefaultSettings },
			log: { ...LoggerDefaultSettings }
		}
	}
}
