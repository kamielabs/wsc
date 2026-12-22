import { CoreEventKind, CoreEventPhase, CoreEventScope, CoreEventsShape, CoreLevel } from "@kamie-oss/core";

/**
 * Events of the WSC logger (log channel).
 *
 * Part of the WSC_EVENTS declaration (@cli/init 20-events.ts) given to CLI.init().
 */
export const WSC_LOGGER_EVENTS = {
	loggerWriteFailed: {
		name: "logger.write.failed",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.warning,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Log file could not be written, logging is disabled for this run: {file} ({detail})"
	},
	loggerNotInitialized: {
		name: "logger.not.initialized",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "The WSC logger is used before the globals hook initialized it"
	}
} as const satisfies CoreEventsShape;
