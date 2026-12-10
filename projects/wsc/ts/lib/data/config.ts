/**
 * Environment variables of the global configuration file (config.env).
 *
 * Single source of the variable names: the Core declarations (cli/init.ts)
 * and the validation schemas (@schemas) both read them from here.
 */
export const GlobalConfigEnv = {
	lang: "NODE_CLI_LANG",
	sandboxed: "WSC_SANDBOXED",
	sandboxPath: "WSC_SANDBOX_PATH",
	target: "WSC_TARGET",
	yes: "WSC_YES",
	consoleLevel: "CONSOLE_LEVEL",
	consoleQuiet: "CONSOLE_QUIET",
	consoleShowLevel: "CONSOLE_SHOW_LEVEL",
	consoleShowTimestamp: "CONSOLE_SHOW_TIMESTAMP",
	consoleShowPhase: "CONSOLE_SHOW_PHASE",
	consoleDisplayMode: "CONSOLE_DISPLAY_MODE",
	consoleColors: "CONSOLE_COLORS",
	logEnabled: "LOG_ENABLED",
	logLevel: "LOG_LEVEL",
	logScope: "LOG_SCOPE",
	logFile: "LOG_FILE",
	logColors: "LOG_COLORS",
	logShowTimestamp: "LOG_SHOW_TIMESTAMP",
	logShowLevel: "LOG_SHOW_LEVEL",
	logShowScope: "LOG_SHOW_SCOPE",
	logShowPhase: "LOG_SHOW_PHASE"
} as const;

/**
 * Accepted text of a boolean setting.
 *
 * Stricter than Core, which also reads "1"/"0" and silently falls back to
 * the default on any other text: WSC rejects everything but these two.
 */
export const GlobalConfigBooleanValues = ["true", "false"] as const;

/**
 * Accepted language code: "en", "fr", "pt-br"...
 */
export const GlobalConfigLangPattern = /^[a-z]{2}(-[a-z]{2})?$/;
