import {
	WSC_CONFIG_EVENTS,
	WSC_CONSOLE_EVENTS,
	WSC_LOGGER_EVENTS,
	WSC_RUN_EVENTS,
	WSC_TARGET_EVENTS,
	WSC_WORKSPACE_EVENTS
} from "@cli/init/events";
import { CoreEventsShape } from "@kamie-oss/core";

/**
 * Every WSC event, given to CLI.init().
 *
 * One file per domain in @cli/init/events, merged here.
 * WARNING: the merge must end with `as const`, otherwise the spread drops
 * `readonly` and the inferred types of ctx() and hooks() change (Core changelog 20261219.1).
 */
export const WSC_EVENTS = {
	...WSC_CONFIG_EVENTS,
	...WSC_TARGET_EVENTS,
	...WSC_WORKSPACE_EVENTS,
	...WSC_RUN_EVENTS,
	...WSC_LOGGER_EVENTS,
	...WSC_CONSOLE_EVENTS
} as const satisfies CoreEventsShape;
