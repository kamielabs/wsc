import type { CoreEventScopeLabel, OutputListenerLevel } from "@kamie-oss/core";

/**
 * Default log file (XDG state directory).
 */
export const defaultLogFile = "~/.local/state/wsc/wsc.log";

/**
 * Minimum levels accepted by the WSC logger: at most "info", like every
 * Core listener (switching the logger off is the enabled setting).
 */
export const LogLevels = ["trace", "debug", "info"] as const satisfies readonly OutputListenerLevel[];

/**
 * Event scopes accepted by the WSC logger.
 *
 * - app: WSC events, plus Core warning/error/fatal (Core rule).
 * - core: every event, Core included.
 */
export const LogScopes = ["app", "core"] as const satisfies readonly (keyof typeof CoreEventScopeLabel)[];

/**
 * Default value of each logger setting: used only by the global options
 * (@cli/init globals/log.ts), the single place the defaults are applied.
 * The LoggerManager has no defaults: it gets every setting from init().
 */
export const defaultLogEnabled = true;
export const defaultLogLevel = "trace" satisfies OutputListenerLevel;
export const defaultLogScope = "app" satisfies keyof typeof CoreEventScopeLabel;
export const defaultLogColors = false;
export const defaultLogShowTimestamp = true;
export const defaultLogShowLevel = true;
export const defaultLogShowScope = true;
export const defaultLogShowPhase = true;
