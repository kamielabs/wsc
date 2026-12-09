import path from "node:path";
import { TargetManagerContext } from "@contexts";
import { WSCTarget } from "@types";

/**
 * Markers identifying WSC managed directories.
 */
export const WorkspaceMarker = ".ws";
export const ProjectMarker = ".pj";

export type TargetResolutionError =
	| "target.path.not.found"
	| "target.path.unmanaged"
	| "target.path.outside.boundary"
	| "target.project.orphan";

/**
 * Resolution result.
 *
 * `checked` lists the directories inspected during the walk,
 * in order, for tracing purposes.
 */
export type TargetResolution =
	| { ok: true; target: WSCTarget; checked: string[] }
	| { ok: false; code: TargetResolutionError; path: string; checked: string[] };

/**
 * Resolves the WSC target from a directory, like pnpm resolves its workspace.
 *
 * Detection walks up from the given directory to the boundary
 * (sandbox root) or to the filesystem root:
 * - the nearest `.pj/` defines the project (if met before any `.ws/`),
 * - the nearest `.ws/` defines the workspace and stops the walk,
 * - a project must belong to a workspace: an orphan `.pj/` is an error.
 *
 * Nothing is cached nor registered: moving or renaming a workspace
 * has no effect on resolution.
 */
export class TargetManager {
	private constructor(
		private readonly _ctx: TargetManagerContext
	) { }

	public static create(ctx: TargetManagerContext): TargetManager {
		return new TargetManager(ctx);
	}

	public static createTest(ctx: TargetManagerContext): TargetManager {
		return new TargetManager(ctx);
	}

	/**
	 * Global scope, no detection.
	 */
	public global(): WSCTarget {
		return { target: "[global]" };
	}

	/**
	 * Automatic detection from the working directory.
	 * Resolves to [global] when no workspace nor project is found.
	 *
	 * @param boundary - Directory never exceeded by the walk (sandbox root).
	 */
	public detect(from: string, boundary?: string): TargetResolution {
		const limit = boundary === undefined ? undefined : path.resolve(boundary);
		const checked: string[] = [];
		let project: string | undefined;
		let current = path.resolve(from);

		if (limit !== undefined && !this._isInside(current, limit)) {
			return { ok: false, code: "target.path.outside.boundary", path: current, checked };
		}

		while (true) {
			checked.push(current);

			if (project === undefined && this._has(current, ProjectMarker)) {
				project = current;
			}

			if (this._has(current, WorkspaceMarker)) {
				return {
					ok: true,
					target: project === undefined
						? { target: "[workspace]", workspace: current }
						: { target: "[project]", project, workspace: current },
					checked
				};
			}

			const parent = path.dirname(current);
			if (parent === current || current === limit) break;
			current = parent;
		}

		if (project !== undefined) {
			return { ok: false, code: "target.project.orphan", path: project, checked };
		}

		return { ok: true, target: { target: "[global]" }, checked };
	}

	/**
	 * Forced target path, resolved against the working directory.
	 * The path must exist, stay inside the boundary and belong
	 * to a workspace or a project.
	 */
	public force(targetPath: string, from: string, boundary?: string): TargetResolution {
		const resolved = path.resolve(from, targetPath);

		if (!this._ctx.providers.fs.exists(resolved)) {
			return { ok: false, code: "target.path.not.found", path: resolved, checked: [] };
		}

		const resolution = this.detect(resolved, boundary);

		if (resolution.ok && resolution.target.target === "[global]") {
			return { ok: false, code: "target.path.unmanaged", path: resolved, checked: resolution.checked };
		}

		return resolution;
	}

	private _isInside(dir: string, root: string): boolean {
		const relative = path.relative(root, dir);
		return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
	}

	private _has(dir: string, marker: string): boolean {
		return this._ctx.providers.fs.exists(path.join(dir, marker));
	}
}
