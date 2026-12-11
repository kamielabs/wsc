import { TargetManagerContext } from "@contexts";
import { ProjectMarker, ProjectNamePattern, WorkspaceMarker } from "@data";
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

	/**
	 * Workspace enclosing the working directory (`-w`), from the workspace
	 * itself or from any of its projects. Only works inside a workspace.
	 */
	public enclosingWorkspace(from: string): TargetResolution {
		const resolution = this.detect(from);
		if (!resolution.ok) return resolution;

		switch (resolution.target.target) {
			case "[workspace]":
				return resolution;
			case "[project]": {
				const workspace = resolution.target.workspace;
				return workspace === undefined
					? { ok: false, event: "targetProjectOrphan", path: resolution.target.project, checked: resolution.checked }
					: { ok: true, target: { target: "[workspace]", workspace }, checked: resolution.checked };
			}
			case "[global]":
				return { ok: false, event: "targetWorkspaceNotFound", path: this._ctx.providers.path.resolve(from), checked: resolution.checked };
		}
	}

	/**
	 * Project of a workspace selected by name (`-p <name>`):
	 * the direct sub-directory `<name>` of the projects directory,
	 * which must hold a project marker (`.pj/`).
	 *
	 * @param workspace - Absolute workspace root.
	 * @param projectsPath - Projects directory, relative to the workspace root.
	 */
	public project(workspace: string, projectsPath: string, name: string): TargetResolution {
		const { path } = this._ctx.providers;

		if (!ProjectNamePattern.test(name)) {
			return { ok: false, event: "targetProjectInvalidName", path: name, checked: [] };
		}

		const project = path.resolve(workspace, projectsPath, name);
		if (!this._has(project, ProjectMarker)) {
			return { ok: false, event: "targetProjectNotFound", path: project, checked: [project] };
		}

		return { ok: true, target: { target: "[project]", project, workspace }, checked: [project] };
	}

	private _has(dir: string, marker: string): boolean {
		const { fs, path } = this._ctx.providers;
		return fs.exists(path.join(dir, marker));
	}
}
