import {
	WSC_CONSOLE_GLOBALS,
	WSC_LOG_GLOBALS,
	WSC_WSC_GLOBALS
} from "@cli/init/globals";
import { CoreGlobalsShape } from "@kamie-oss/core";

/**
 * Every WSC global, by group (wsc, console, log), given to CLI.init().
 *
 * One file per group in @cli/init/globals, merged here.
 * WARNING: the merge must end with `as const` (see 20-events.ts).
 */
export const WSC_GLOBALS = {
	...WSC_WSC_GLOBALS,
	...WSC_CONSOLE_GLOBALS,
	...WSC_LOG_GLOBALS
} as const satisfies CoreGlobalsShape;
