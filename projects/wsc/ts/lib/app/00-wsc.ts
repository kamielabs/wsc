import { GlobalConfigManagerContext } from "@contexts";
import {
	ActivationManager,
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
import {
	ObserveEngine,
	ReconcileEngine
} from "@engines";
import { ENVFileNodeProvider } from "@providers/ENVFile";
import { FsNodeProvider } from "@providers/FS";
import { JSONFileNodeProvider } from "@providers/JSONFile";
import { LogFileNodeProvider } from "@providers/LogFile";
import { PromptNodeProvider } from "@providers/Prompt";
import { PathNodeProvider } from "@providers/Path";
import { SystemNodeProvider } from "@providers/System";
import { ZodValidatorProvider } from "@providers/Validator";
import { DiagnosticsService } from "@services";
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

// Trace and debug for the managers, plugged by the globals hook once the console is usable
const services = { diagnostics: DiagnosticsService.create() };

const referential = ReferentialManager.create({
	providers: {
		fs,
		path,
		json,
		validator
	},
	services
});

const run = RunManager.create({
	managers: {
		referential,
		activation: ActivationManager.create({ services }),
		state: StateManager.create({ providers: { fs, path }, services }),
		wanted: WantedManager.create({ services }),
		plan: PlanManager.create({ providers: { path, system }, services }),
		gate: GateManager.create({ providers: { prompt }, services }),
		apply: ApplyManager.create({ providers: { fs, path }, services })
	},
	services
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
	diagnostics: services.diagnostics,
	prompt,
	config: {
		global: GlobalConfigManager.create(globalCfgMgrCtx)
	},
	targets: TargetManager.create({
		providers: {
			fs,
			path,
			system
		},
		services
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
			global: []
		}
	}
}
