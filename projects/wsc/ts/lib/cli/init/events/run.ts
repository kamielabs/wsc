import { CoreEventKind, CoreEventPhase, CoreEventScope, CoreEventsShape, CoreLevel } from "@kamie-oss/core";

/**
 * Events of the run workflow: gate (confirmation), run transitions, plan, apply.
 *
 * Part of the WSC_EVENTS declaration (@cli/init 20-events.ts) given to CLI.init().
 */
export const WSC_RUN_EVENTS = {
	confirmationRequired: {
		name: "confirmation.required",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Confirmation required but nobody can be asked (quiet console or no interactive terminal): run again with -y/--yes before the module, nothing was done"
	},
	confirmationDeclined: {
		name: "confirmation.declined",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Aborted, nothing was done"
	},
	runInvalidTransition: {
		name: "run.invalid.transition",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.fatal,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Invalid run transition: {detail} (WSC internal error, nothing more was done)"
	},
	optionNotPositiveInteger: {
		name: "option.not.positive.integer",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Option --{option} expects a whole number of at least 1 (got {value})"
	},
	planResourceNotRead: {
		name: "plan.resource.not.read",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.fatal,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "The state phase did not read {path}, which the plan compares (WSC internal error, nothing was written)"
	},
	planResourceConflict: {
		name: "plan.resource.conflict",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Plan refused: {path} exists on disk but is not what WSC expects (file instead of directory, or the other way round), nothing was written"
	},
	planOrderImpossible: {
		name: "plan.order.impossible",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Plan refused: no order satisfies the preconditions of {path} (declaration error), nothing was written"
	},
	applyFailed: {
		name: "apply.failed",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Stopped at {path}: {detail} ({done} done, 1 not done, {notAttempted} not attempted). Nothing was rolled back: fix the cause, then run again"
	}
} as const satisfies CoreEventsShape;
