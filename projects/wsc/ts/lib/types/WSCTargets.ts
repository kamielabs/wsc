/**
 * Target selection requested by the user (wsc.target global option).
 *
 * - "[auto]": detect from the working directory.
 * - "[global]": force the global WSC scope.
 * - "[workspace]": the workspace enclosing the working directory.
 * - any other value: path to resolve as a forced target.
 *
 * A project selected by name (wsc.project global option) is
 * not a target request value: it requires "[auto]".
 */
export type WSCTargetRequest = "[auto]" | "[global]" | "[workspace]" | (string & {});

/**
 * Resolved WSC target.
 *
 * - [global]: outside of any workspace or project.
 * - [workspace]: inside a workspace (`.ws/`), outside of its projects.
 * - [project]: inside a project (`.pj/`), with its enclosing workspace if any.
 */
export type WSCTarget =
	| { target: "[global]" }
	| { target: "[workspace]"; workspace: string }
	| { target: "[project]"; project: string; workspace?: string };

export type WSCTargetType = WSCTarget["target"];

/**
 * Core event keys a target resolution can fail with.
 */
export type TargetResolutionErrorEvent =
	| "targetPathNotFound"
	| "targetPathUnmanaged"
	| "targetProjectOrphan"
	| "targetWorkspaceNotFound"
	| "targetProjectInvalidName"
	| "targetProjectNotFound";

/**
 * Target resolution result.
 *
 * `checked` lists the directories inspected during the walk,
 * in order, for tracing purposes.
 */
export type TargetResolution =
	| { ok: true; target: WSCTarget; checked: string[] }
	| { ok: false; event: TargetResolutionErrorEvent; path: string; checked: string[] };

/**
 * Sandbox request (dev stage), translated as is from the stage options:
 * - disabled: WSC works from the process cwd,
 * - enabled: WSC works as if started from `path` (raw option value,
 *   "" when not defined; "~" means the user home directory).
 */
export type WSCSandboxRequest =
	| { enabled: false }
	| { enabled: true; path: string };

/**
 * Resolved WSC working directory.
 * The sandbox (dev) only replaces the process cwd: everything else
 * behaves exactly like a real run started from that directory.
 */
export type WSCWorkingDirectory =
	| { ok: true; cwd: string; sandboxed: boolean }
	| { ok: false; event: "sandboxInvalidPath" }
	| { ok: false; event: "sandboxPathNotFound"; path: string };
