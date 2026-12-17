import { GlobalConfigManagerContext } from "@contexts";
import { ConsoleDefaultSettings, LoggerDefaultSettings } from "@data";
import {
	ApplyManager,
	ConsoleManager,
	GateManager,
	GlobalConfigManager,
	LoggerManager,
	PlanManager,
	ReferentialManager,
	RunManager,
	StateManager,
	TargetManager,
	WantedManager
} from "@managers";
import { ObserveEngine, ReconcileEngine } from "@engines";
import { ENVFileNodeProvider } from "@providers/ENVFile";
import { FsNodeProvider } from "@providers/FS";
import { JSONFileNodeProvider } from "@providers/JSONFile";
import { LogFileNodeProvider } from "@providers/LogFile";
import { PromptNodeProvider } from "@providers/Prompt";
import { PathNodeProvider } from "@providers/Path";
import { SystemNodeProvider } from "@providers/System";
import { ZodValidatorProvider } from "@providers/Validator";
import { ActivationService } from "@services";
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

const system = SystemNodeProvider.create();
const prompt = PromptNodeProvider.create();

const referential = ReferentialManager.create({
	providers: {
		fs,
		path,
		json,
		validator
	}
});

const run = RunManager.create({
	managers: {
		referential,
		state: StateManager.create({ providers: { fs, path } }),
		wanted: WantedManager.create(),
		plan: PlanManager.create({ providers: { path, system } }),
		gate: GateManager.create({ providers: { prompt } }),
		apply: ApplyManager.create({ providers: { fs, path } })
	},
	services: {
		activation: ActivationService.create()
	}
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
	prompt,
	config: {
		global: GlobalConfigManager.create(globalCfgMgrCtx)
	},
	targets: TargetManager.create({
		providers: {
			fs,
			path,
			system
		}
	}),
	referential,
	run,
	engines: {
		reconcile: ReconcileEngine.create({ managers: { run } }),
		observe: ObserveEngine.create({ managers: { run } })
	},
	data: {
		cwd: '',
		targetRequest: { target: "[auto]", project: "" },
		yes: false,
		config: {
			globalFile: '',
			global: [],
			console: { ...ConsoleDefaultSettings },
			log: { ...LoggerDefaultSettings }
		}
	}
}
