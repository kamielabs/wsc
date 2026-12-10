import type { CoreEventScopeLabel, OutputListenerLevel } from "@kamie-oss/core";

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
