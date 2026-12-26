import { StateManagerContext } from "@contexts";
import { WSCActiveEntry, WSCRealResource, WSCState } from "@types";

/**
 * Phase "state": reads what the disk holds, never writes, judges nothing.
 *
 * Reads the names inside the workspace root, then what is at the path of each
 * active entry (phase activation). A path that holds something else than the
 * entry declares is reported as it is: the plan makes a finding of it.
 */
export class StateManager {
	private constructor(
		private readonly _ctx: StateManagerContext
	) { }

	public static create(ctx: StateManagerContext): StateManager {
		return new StateManager(ctx);
	}

	public static createTest(ctx: StateManagerContext): StateManager {
		return new StateManager(ctx);
	}

	/**
	 * @param root - Absolute workspace root (an existing directory: the WSC working directory).
	 * @param entries - The active entries: which paths to read, and what each one declares (directory or file).
	 */
	public async read(root: string, entries: readonly WSCActiveEntry[]): Promise<WSCState> {
		const { fs } = this._ctx.providers;
		const { diagnostics } = this._ctx.services;
		const { trace } = diagnostics;
		await trace.enter("StateManager.read", { root, paths: entries.map((active) => active.pathFromWorkspace) });

		const rootEntries = fs.isDirectory(root) ? fs.readDir(root).sort() : [];
		const resources: WSCRealResource[] = [];
		for (const active of entries) {
			resources.push(await this._readPathOnDisk(root, active));
		}

		const found = resources.filter((resource) => resource.found).length;
		await diagnostics.debug({ key: "runState", values: { found: String(found), absent: String(resources.length - found) } });
		return trace.result("StateManager.read", { root, rootEntries, resources });
	}

	/** What is on disk at the path of an entry: nothing, a directory (its names), a file (its text). */
	private async _readPathOnDisk(root: string, active: WSCActiveEntry): Promise<WSCRealResource> {
		const { fs } = this._ctx.providers;
		const { entry, pathFromWorkspace } = active;
		// resolve drops the "/" that ends a directory path: with it, the disk would answer
		// "absent" for a FILE sitting where a directory is declared.
		const absolute = this._ctx.providers.path.resolve(root, pathFromWorkspace);
		await this._ctx.services.diagnostics.trace.enter("StateManager._readPathOnDisk", { declared: entry.type, absolute });

		if (!fs.exists(absolute)) {
			return { path: pathFromWorkspace, found: false };
		}
		if (fs.isDirectory(absolute)) {
			return { path: pathFromWorkspace, found: true, kind: "directory", entries: fs.readDir(absolute).sort() };
		}
		if (entry.type === "dir") {
			return { path: pathFromWorkspace, found: true, kind: "notDirectory" };
		}
		return { path: pathFromWorkspace, found: true, kind: "file", content: fs.readText(absolute) };
	}
}
