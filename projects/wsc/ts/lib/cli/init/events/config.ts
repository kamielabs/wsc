import { CoreEventKind, CoreEventPhase, CoreEventScope, CoreEventsShape, CoreLevel } from "@kamie-oss/core";

/**
 * Events of the global WSC configuration (config show/set/reset, stage file).
 *
 * Part of the WSC_EVENTS declaration (@cli/init 20-events.ts) given to CLI.init().
 */
export const WSC_CONFIG_EVENTS = {
	globalConfigSettingNotFound: {
		name: "global.config.setting.not.found",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Setting {name} not found"
	},
	configKeyNotFound: {
		name: "config.key.not.found",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Key {key} not found in the referential of target {target} (wsc config show lists the keys)"
	},
	globalConfigSetArgsMissing: {
		name: "global.config.set.args.missing",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "This command required exactly two arguments"
	},
	globalConfigUnsupportedStage: {
		name: "global.config.unsupported.stage",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Stage {detail} has no global configuration: {file}"
	},
	globalConfigInvalidLine: {
		name: "global.config.invalid.line",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Invalid line {detail} in global configuration (expected KEY=VALUE). Fix it, or restore the defaults with: wsc -g config reset ({file})"
	},
	globalConfigDuplicateKey: {
		name: "global.config.duplicate.key",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Variable {detail} is defined twice in global configuration. Fix it, or restore the defaults with: wsc -g config reset ({file})"
	},
	globalConfigUnknownKey: {
		name: "global.config.unknown.key",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Unknown variable {detail} in global configuration. Fix it, or restore the defaults with: wsc -g config reset ({file})"
	},
	globalConfigInvalidValue: {
		name: "global.config.invalid.value",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Invalid or missing value of {detail} in global configuration. Fix it, or restore the defaults with: wsc -g config reset ({file})"
	},
	globalConfigInvalidEnv: {
		name: "global.config.invalid.env",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Invalid value of environment variable {detail} (overrides global configuration {file})"
	},
	globalConfigSetInvalidValue: {
		name: "global.config.set.invalid.value",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Invalid value for setting {name}: \"{value}\""
	},
	globalConfigSetDone: {
		name: "global.config.set.done",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.info,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Setting {name} ({env}) set to \"{value}\" in global configuration: {file}"
	},
	globalConfigResetBackup: {
		name: "global.config.reset.backup",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.info,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Previous global configuration saved as {file}"
	},
	globalConfigResetDone: {
		name: "global.config.reset.done",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.info,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Global configuration reset to defaults: {file}"
	}
} as const satisfies CoreEventsShape;
