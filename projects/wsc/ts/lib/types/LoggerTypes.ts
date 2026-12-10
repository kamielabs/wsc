import type { CoreEventScopeLabel, OutputListenerLevel } from "@kamie-oss/core";

export type LoggerManagerSettings = {
	/**
	 * When false, no listener is registered: nothing is logged.
	 */
	enabled?: boolean;

	/**
	 * Minimum level accepted by the WSC logger listener.
	 * Applied through Core output listener options.
	 */
	level?: OutputListenerLevel;

	/**
	 * Event scope accepted by the WSC logger listener.
	 * Applied through Core output listener options.
	 */
	scope?: keyof typeof CoreEventScopeLabel;

	/**
	 * Log file path (resolved by the globals hook).
	 */
	file?: string;
	colorMode?: boolean;
	showTS?: boolean;
	showLevel?: boolean;
	showScope?: boolean;
	showPhase?: boolean;
};

/**
 * First log write failure: the logger is disabled for the rest of the run.
 */
export type LoggerWriteFailure = {
	file: string;
	detail: string;
};

/**
 * Called once, on the first log write failure.
 */
export type LoggerWriteFailedHandler = (failure: LoggerWriteFailure) => Promise<void>;
