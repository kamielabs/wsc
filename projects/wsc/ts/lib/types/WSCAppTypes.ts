import type { ObserveEngine, ReconcileEngine } from "@engines"
import { ConsoleManager, GlobalConfigManager, LoggerManager, ReferentialManager, RunManager, TargetManager } from "@managers"
import type { PromptProvider } from "@providers/Prompt"
import type { DiagnosticsService } from "@services"
import { GlobalConfigEntries, GlobalConfigFailure, ReferentialFailure, ReferentialTableFailure, WSCReferential, WSCTarget } from "@types"

export type WSCAppType = {
	console: ConsoleManager;
	logger: LoggerManager;
	/**
	 * Trace and debug of the managers: plugged once by the globals hook.
	 */
	diagnostics: DiagnosticsService;
	/**
	 * Terminal prompt, used only through the confirmChange helper.
	 */
	prompt: PromptProvider;
	config: {
		global: GlobalConfigManager;
	};
	targets: TargetManager;
	referential: ReferentialManager;
	/**
	 * Controls a run: one method per phase, transitions checked, facts frozen.
	 */
	run: RunManager;
	/**
	 * Engines: each one chains the phases of one run path.
	 */
	engines: {
		reconcile: ReconcileEngine;
		observe: ObserveEngine;
	};
	data: {
		/**
		 * Directory WSC considers as its working directory:
		 * the sandbox path when sandboxed, the process cwd otherwise.
		 */
		cwd: string;
		/**
		 * Target as requested (globals): wsc.target and wsc.project ("" when not given).
		 */
		targetRequest: { target: string; project: string };
		target?: WSCTarget;
		/**
		 * Referential of the target workspace, read once after the target
		 * (workspace or project target only). Frozen for the following phases.
		 */
		referential?: WSCReferential | undefined;
		/**
		 * Referential read failure, when invalid: kept, thrown by the
		 * before-action guard (help and version still run).
		 */
		referentialInvalid?: ReferentialFailure | ReferentialTableFailure | undefined;
		/**
		 * --yes global (script mode): every change is confirmed without asking.
		 */
		yes: boolean;
		config: {
			globalFile: string;
			global: GlobalConfigEntries;
			/**
			 * Validation failure of the global configuration, when invalid.
			 */
			invalid?: GlobalConfigFailure | undefined;
		}
	}
}
