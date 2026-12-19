import {
	WSC_CONSOLE_GLOBALS,
	WSC_LOG_GLOBALS,
	WSC_WSC_GLOBALS
} from "@data/cli/globals";
import { CoreGlobalsShape } from "@kamie-oss/core";

/**
 * Every WSC global, by group (wsc, console, log), given to CLI.init().
 *
 * One file per group (00-globals-*.ts), merged here.
 * WARNING: the merge must end with `as const` (see 10-events.ts).
 */
export const WSC_GLOBALS = {
	...WSC_WSC_GLOBALS,
	...WSC_CONSOLE_GLOBALS,
	...WSC_LOG_GLOBALS
} as const satisfies CoreGlobalsShape;
