import { TargetManagerContext } from "@contexts";
import { ProjectMarker, WorkspaceMarker } from "@data";
import { TargetResolution, WSCTarget, WSCWorkingDirectory } from "@types";

/**
 * Resolves the WSC target from a directory, like pnpm resolves its workspace.
 *
 * Detection walks up from the given directory to the filesystem root:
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
	 * Directory WSC considers as its working directory:
	 * the sandbox path when sandboxed (dev), the process cwd otherwise.
	 * Both resolved to absolute paths. The sandbox only replaces the cwd
	 * ("run as if I were there"): it bounds nothing. It must exist.
	 */
	public workingDirectory(processCwd: string, sandbox: string | undefined): WSCWorkingDirectory {
		const { fs, path } = this._ctx.providers;

		if (sandbox === undefined) {
			return { ok: true, cwd: path.resolve(processCwd), sandboxed: false };
		}

		const sandboxDir = path.resolve(sandbox);
		if (!fs.isDirectory(sandboxDir)) {
			return { ok: false, event: "sandboxPathNotFound", path: sandboxDir };
		}

		return { ok: true, cwd: sandboxDir, sandboxed: true };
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
	 */
	public detect(from: string): TargetResolution {
		const { path } = this._ctx.providers;
		const checked: string[] = [];
		let project: string | undefined;
		let current = path.resolve(from);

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
			if (parent === current) break;
			current = parent;
		}

		if (project !== undefined) {
			return { ok: false, event: "targetProjectOrphan", path: project, checked };
		}

		return { ok: true, target: { target: "[global]" }, checked };
	}

	/**
	 * Forced target path, resolved against the working directory.
	 * The path must exist and belong to a workspace or a project.
	 */
	public force(targetPath: string, from: string): TargetResolution {
		const { path } = this._ctx.providers;
		const resolved = path.resolve(from, targetPath);

		if (!this._ctx.providers.fs.exists(resolved)) {
			return { ok: false, event: "targetPathNotFound", path: resolved, checked: [] };
		}

		const resolution = this.detect(resolved);

		if (resolution.ok && resolution.target.target === "[global]") {
			return { ok: false, event: "targetPathUnmanaged", path: resolved, checked: resolution.checked };
		}

		return resolution;
	}

	private _has(dir: string, marker: string): boolean {
		const { fs, path } = this._ctx.providers;
		return fs.exists(path.join(dir, marker));
	}
}
