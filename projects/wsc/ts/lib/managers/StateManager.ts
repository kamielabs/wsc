import { StateManagerContext } from "@contexts";
import { WSCRealResource, WSCState } from "@types";

/**
 * Phase "state": reads what the disk holds, never writes.
 *
 * Reads the entries of the workspace root, then each probed resource
 * (paths relative to the root, "/" separated, directories end with "/").
 * Which paths to probe is given by the active bricks' declarations.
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
	 * @param probes - Resource paths to read, relative to the root.
	 */
	public read(root: string, probes: readonly string[]): WSCState {
		const { fs } = this._ctx.providers;

		return {
			root,
			rootEntries: fs.isDirectory(root) ? fs.readDir(root).sort() : [],
			resources: probes.map((probe) => this._probe(root, probe))
		};
	}

	private _probe(root: string, relative: string): WSCRealResource {
		const { fs, path } = this._ctx.providers;
		// Without the trailing "/" of a directory: a file at that path must be found too (wrong kind).
		const absolute = path.join(root, relative.endsWith("/") ? relative.slice(0, -1) : relative);

		if (!fs.exists(absolute)) {
			return { path: relative, found: false };
		}
		if (fs.isDirectory(absolute)) {
			return { path: relative, found: true, kind: "directory", entries: fs.readDir(absolute).sort() };
		}
		if (relative.endsWith("/")) {
			return { path: relative, found: true, kind: "other" };
		}
		return { path: relative, found: true, kind: "file", content: fs.readText(absolute) };
	}
}
