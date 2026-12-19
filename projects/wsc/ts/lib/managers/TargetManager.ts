import { TargetManagerContext } from "@contexts";
import { ReferentialPatterns } from "@data";
import { ReferentialHelpers } from "@helpers";
import { TargetResolution, WSCSandboxRequest, WSCTarget, WSCWorkingDirectory } from "@types";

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
	 * Directory WSC considers as its working directory. The whole rule:
	 * - sandbox disabled: the process cwd;
	 * - sandbox enabled without a path: error sandboxInvalidPath;
	 * - sandbox enabled with a path that is not an existing directory:
	 *   error sandboxPathNotFound;
	 * - sandbox enabled: its path ("~" = user home, relative = from the process cwd).
	 *
	 * The sandbox only replaces the cwd ("run as if I were there"): it bounds nothing.
	 */
	public workingDirectory(processCwd: string, sandbox: WSCSandboxRequest): WSCWorkingDirectory {
		const { fs, path, system } = this._ctx.providers;

		if (!sandbox.enabled) {
			return { ok: true, cwd: path.resolve(processCwd), sandboxed: false };
		}

		const requested = sandbox.path.trim();
		if (requested === "") {
			return { ok: false, event: "sandboxInvalidPath" };
		}

		const expanded = requested === "~" || requested.startsWith("~/")
			? path.join(system.homeDir(), requested.slice(1))
			: requested;
		const sandboxDir = path.resolve(processCwd, expanded);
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

			if (project === undefined && this._has(current, ReferentialHelpers.markers().project)) {
				project = current;
			}

			if (this._has(current, ReferentialHelpers.markers().workspace)) {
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
	 * the direct sub-directory `<name>` of the projects directory
	 * (fixed in v1), which must hold a project marker (`.pj/`).
	 *
	 * @param workspace - Absolute workspace root.
	 */
	public project(workspace: string, name: string): TargetResolution {
		const { path } = this._ctx.providers;

		if (!ReferentialPatterns.projectName.test(name)) {
			return { ok: false, event: "targetProjectInvalidName", path: name, checked: [] };
		}

		const project = path.resolve(workspace, ReferentialHelpers.markers().projects, name);
		if (!this._has(project, ReferentialHelpers.markers().project)) {
			return { ok: false, event: "targetProjectNotFound", path: project, checked: [project] };
		}

		return { ok: true, target: { target: "[project]", project, workspace }, checked: [project] };
	}

	private _has(dir: string, marker: string): boolean {
		const { fs, path } = this._ctx.providers;
		return fs.exists(path.join(dir, marker));
	}
}
