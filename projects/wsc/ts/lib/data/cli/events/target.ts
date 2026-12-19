import { CoreEventKind, CoreEventPhase, CoreEventScope, CoreEventsShape, CoreLevel } from "@kamie-oss/core";

/**
 * Events of the target resolution: sandbox, target path, workspace, project.
 *
 * Part of the WSC_EVENTS declaration (@data/cli 10-events.ts) given to CLI.init().
 */
export const WSC_TARGET_EVENTS = {
	unexpectedTarget: {
		name: "unexpected.target",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.fatal,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "WSC Tool could not determinate target, please check your settings"
	},
	targetNotSupported: {
		name: "target.not.supported",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Action \"{action}\" is not available for target {target}"
	},
	sandboxInvalidPath: {
		name: "sandbox.invalid.path",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.fatal,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Sandbox mode is enabled but no valid sandbox path is defined"
	},
	sandboxPathNotFound: {
		name: "sandbox.path.not.found",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.fatal,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Sandbox directory not found (create it or change the sandbox path): {path}"
	},
	targetPathNotFound: {
		name: "target.path.not.found",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.fatal,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Target path not found: {path}"
	},
	targetPathUnmanaged: {
		name: "target.path.unmanaged",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.fatal,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Target path is not inside a WSC workspace or project: {path}"
	},
	targetProjectOrphan: {
		name: "target.project.orphan",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.fatal,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Project does not belong to any WSC workspace: {path}"
	},
	targetWorkspaceNotFound: {
		name: "target.workspace.not.found",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.fatal,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "No WSC workspace found from {path}: --workspace only works inside a workspace (use --target-path otherwise)"
	},
	targetProjectInvalidName: {
		name: "target.project.invalid.name",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.fatal,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "Invalid project name: {path}"
	},
	targetProjectNotFound: {
		name: "target.project.not.found",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.fatal,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "No WSC project at {path}"
	},
	targetConflict: {
		name: "target.conflict",
		phase: CoreEventPhase.runtime,
		level: CoreLevel.fatal,
		kind: CoreEventKind.message,
		scope: CoreEventScope.app,
		template: "--project cannot be combined with another target ({target}): use one of --global, --workspace, --target-path, --project"
	}
} as const satisfies CoreEventsShape;
