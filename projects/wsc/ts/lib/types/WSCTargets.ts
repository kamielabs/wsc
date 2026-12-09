/**
 * Target selection requested by the user (wsc.target global option).
 *
 * - "[auto]": detect from the working directory.
 * - "[global]": force the global WSC scope.
 * - any other value: path to resolve as a forced target.
 */
export type WSCTargetRequest = "[auto]" | "[global]" | (string & {});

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
	| "targetPathOutsideSandbox"
	| "targetProjectOrphan";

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
 * Resolved WSC working directory.
 */
export type WSCWorkingDirectory = {
	/** Absolute directory WSC works from. */
	cwd: string;
	/** Absolute sandbox root when sandboxed: never exceeded by WSC. */
	sandbox: string | undefined;
};
