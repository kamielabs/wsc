import { CoreEventKind, CoreEventPhase, CoreEventScope, CoreEventsShape, CoreLevel } from "@kamie-oss/core";

/**
 * Events of the workspaces module (ws init, ws check) and of the referential read.
 *
 * Part of the WSC_EVENTS declaration (@data/cli 20-events.ts) given to CLI.init().
 */
export const WSC_WORKSPACE_EVENTS = {
	referentialLineFailed: {
		name: "referential.line.failed",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "✘ {path}: {problem} → error, rule \"{rule}\" (the WSC model cannot be read: nothing else is checked)"
	},
	workspaceInitArgsInvalid: {
		name: "workspace.init.args.invalid",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Usage: {usage}"
	},
	workspaceCheckArgsInvalid: {
		name: "workspace.check.args.invalid",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Usage: {usage}"
	},
	workspaceCheckFailed: {
		name: "workspace.check.failed",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Workspace \"{name}\" check failed: {errors} error(s), {warnings} warning(s), {off} off"
	},
	workspaceInitTargetOption: {
		name: "workspace.init.target.option",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "ws init works on the WSC working directory only: run it without -g, -w, -t or -p (target requested: {target})"
	},
	workspaceInitInvalidName: {
		name: "workspace.init.invalid.name",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "The directory name \"{value}\" cannot be a workspace name: {problem}, rule \"workspaceConfigName\" (rename the directory)"
	},
	workspaceInitAlreadyManaged: {
		name: "workspace.init.already.managed",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "This directory already belongs to a WSC workspace or project ({path}): nothing was written"
	},
	workspaceInitNotEmpty: {
		name: "workspace.init.not.empty",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Directory is not empty and not managed by WSC, nothing was written: {path}"
	},
	workspaceInitForbiddenPath: {
		name: "workspace.init.forbidden.path",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "System paths are forbidden for a workspace, nothing was written: {path}"
	},
	workspaceInitOutsideHome: {
		name: "workspace.init.outside.home",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Only the current user's home directory is allowed under /home, nothing was written: {path}"
	}
} as const satisfies CoreEventsShape;
