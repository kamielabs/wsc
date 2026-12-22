import { CoreEventKind, CoreEventPhase, CoreEventScope, CoreEventsShape, CoreLevel } from "@kamie-oss/core";

/**
 * Events of the WSC console (default channel).
 *
 * Part of the WSC_EVENTS declaration (@cli/init 20-events.ts) given to CLI.init().
 */
export const WSC_CONSOLE_EVENTS = {
	consoleNotInitialized: {
		name: "console.not.initialized",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "The WSC console is used before the globals hook initialized it"
	}
} as const satisfies CoreEventsShape;
