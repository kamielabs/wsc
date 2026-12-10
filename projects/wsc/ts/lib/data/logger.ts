import type { CoreEventScopeLabel, OutputListenerLevel } from "@kamie-oss/core";
import type { LoggerManagerSettings } from "@types";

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
 * WSC logger settings used until the globals hook applies the resolved ones.
 */
export const LoggerDefaultSettings: Required<LoggerManagerSettings> = {
	enabled: true,
	level: "trace",
	scope: "app",
	file: defaultLogFile,
	colorMode: false,
	showTS: true,
	showLevel: true,
	showScope: true,
	showPhase: true
};
