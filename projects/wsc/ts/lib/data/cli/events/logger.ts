import { CoreEventKind, CoreEventPhase, CoreEventScope, CoreEventsShape, CoreLevel } from "@kamie-oss/core";

/**
 * Events of the WSC logger (log channel).
 *
 * Part of the WSC_EVENTS declaration (@data/cli 10-events.ts) given to CLI.init().
 */
export const WSC_LOGGER_EVENTS = {
	loggerWriteFailed: {
		name: "logger.write.failed",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.warning,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Log file could not be written, logging is disabled for this run: {file} ({detail})"
	}
} as const satisfies CoreEventsShape;
