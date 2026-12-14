import { GlobalConfigManagerContext } from "@contexts";
import { ConsoleDefaultSettings, LoggerDefaultSettings } from "@data";
import {
	ConsoleManager,
	GlobalConfigManager,
	LoggerManager,
	ProjectsManager,
	RulesManager,
	TargetManager,
	ToolchainManager,
	VersionControlManager,
	WorkspacesManager
} from "@managers";
import { ENVFileNodeProvider } from "@providers/ENVFile";
import { FsNodeProvider } from "@providers/FS";
import { JSONFileNodeProvider } from "@providers/JSONFile";
import { LogFileNodeProvider } from "@providers/LogFile";
import { PnpmProvider } from "@providers/PackageManager";
import { PromptNodeProvider } from "@providers/Prompt";
import { PathNodeProvider } from "@providers/Path";
import { ProcessNodeProvider } from "@providers/Process";
import { SystemNodeProvider } from "@providers/System";
import { EslintProvider, TscProvider, TsupProvider, TsxProvider, VitestProvider } from "@providers/Tool";
import { ZodValidatorProvider } from "@providers/Validator";
import { GitProvider } from "@providers/VersionControl";
import { WSCAppType } from "@types";

const fs = FsNodeProvider.create();
const path = PathNodeProvider.create();
const validator = ZodValidatorProvider.create();
const system = SystemNodeProvider.create();
const process = ProcessNodeProvider.create();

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
		json,
		process,
	},
});

const projects = ProjectsManager.create({
	providers: {
		fs,
		path,
		json,
		packageManager,
		validator
	}
});

const toolchain = ToolchainManager.create({
	providers: {
		fs,
		packageManager,
		path,
		tools: {
			eslint: EslintProvider.create(),
			tsc: TscProvider.create(),
			tsup: TsupProvider.create(),
			tsx: TsxProvider.create(),
			vitest: VitestProvider.create()
		}
	}
});

const versionControl = VersionControlManager.create({
	providers: {
		fs,
		path,
		json,
		packageManager,
		validator,
		versionControl: GitProvider.create(),
	},
	managers: {
		projects,
		toolchain
	}
});

const rules = RulesManager.create({
	providers: {
		path,
		json,
		validator
	},
	managers: {
		toolchain
	}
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
			projects,
			toolchain,
			versionControl,
			rules
		}
	}),
	vcs: versionControl,
	projects,
	toolchain,
	rules,
	targets: TargetManager.create({
		providers: {
			fs,
			path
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
