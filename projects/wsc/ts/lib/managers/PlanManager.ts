import { PlanManagerContext } from "@contexts";
import { ForbiddenPaths, UsersHomeRoot } from "@data";
import { WSCOperation, WSCPlan, WSCRealResource, WSCReferentialChange, WSCState, WSCWanted, WSCWantedResource } from "@types";

/**
 * Phase "plan": the gap between wanted and real state, as ordered
 * operations, or a refusal. Pure: never touches the machine.
 *
 * 1. Preconditions of the referential change (e.g. ws init: an empty,
 *    unmanaged directory, outside system paths and other users' homes).
 * 2. Diff, resource by resource: missing → create; file with another
 *    content → update; same → nothing; another kind on disk → refusal.
 * 3. Order: an operation runs once its parent directory exists, or is
 *    created by an earlier operation.
 */
export class PlanManager {
	private constructor(
		private readonly _ctx: PlanManagerContext
	) { }

	public static create(ctx: PlanManagerContext): PlanManager {
		return new PlanManager(ctx);
	}

	public static createTest(ctx: PlanManagerContext): PlanManager {
		return new PlanManager(ctx);
	}

	public plan(change: WSCReferentialChange, state: WSCState, wanted: WSCWanted): WSCPlan {
		const refusal = this._preconditions(change, state);
		if (refusal !== undefined) return refusal;

		const operations: WSCOperation[] = [];
		for (const resource of wanted.resources) {
			const real = state.resources.find((candidate) => candidate.path === resource.path) ?? { path: resource.path, found: false };
			const diff = this._diff(resource, real);
			if (diff === "conflict") {
				return { ok: false, event: "planResourceConflict", path: resource.path };
			}
			if (diff !== undefined) operations.push(diff);
		}

		return this._order(wanted.root, operations, state);
	}

	private _preconditions(change: WSCReferentialChange, state: WSCState): Extract<WSCPlan, { ok: false }> | undefined {
		const { path, system } = this._ctx.providers;

		switch (change.kind) {
			case "createWorkspace": {
				const root = path.resolve(change.root);

				if (change.enclosing !== undefined) {
					return { ok: false, event: "workspaceInitAlreadyManaged", path: change.enclosing };
				}

				const forbidden = ForbiddenPaths.some((entry) => {
					const isFilesystemRoot = path.dirname(entry) === entry;
					return root === entry || (!isFilesystemRoot && path.contains(entry, root));
				});
				if (forbidden) {
					return { ok: false, event: "workspaceInitForbiddenPath", path: root };
				}

				if (path.contains(UsersHomeRoot, root) && !path.contains(system.homeDir(), root)) {
					return { ok: false, event: "workspaceInitOutsideHome", path: root };
				}

				if (state.rootEntries.length > 0) {
					return { ok: false, event: "workspaceInitNotEmpty", path: root };
				}

				return undefined;
			}
		}
	}

	/**
	 * The operation that makes `real` match `resource`, undefined when it already does.
	 */
	private _diff(resource: WSCWantedResource, real: WSCRealResource): WSCOperation | "conflict" | undefined {
		if (!real.found) {
			return resource.kind === "directory"
				? { kind: "createDirectory", path: resource.path, by: "wsc" }
				: { kind: "writeFile", path: resource.path, content: resource.content, change: "create", by: "wsc" };
		}

		if (real.kind !== resource.kind) {
			return "conflict";
		}

		if (resource.kind === "file" && real.kind === "file" && real.content !== resource.content) {
			return { kind: "writeFile", path: resource.path, content: resource.content, change: "update", by: "wsc" };
		}

		return undefined;
	}

	/**
	 * Orders the operations by their precondition: the parent directory
	 * (the root itself, a directory found on disk, or one created earlier).
	 */
	private _order(root: string, operations: WSCOperation[], state: WSCState): WSCPlan {
		const available = new Set(state.resources
			.filter((resource) => resource.found && resource.kind === "directory")
			.map((resource) => resource.path));
		const pending = [...operations];
		const ordered: WSCOperation[] = [];

		while (pending.length > 0) {
			const index = pending.findIndex((operation) => {
				const parent = this._parent(operation.path);
				return parent === "" || available.has(parent);
			});
			const next = index === -1 ? undefined : pending.splice(index, 1)[0];
			if (next === undefined) {
				return { ok: false, event: "planOrderImpossible", path: pending[0]?.path ?? "" };
			}
			ordered.push(next);
			if (next.kind === "createDirectory") available.add(next.path);
		}

		return { ok: true, root, operations: ordered };
	}

	/**
	 * Parent directory of a relative path ("" = the workspace root).
	 * ".ws/wsc.json" → ".ws/", ".ws/.state/" → ".ws/", ".ws/" → "".
	 */
	private _parent(relative: string): string {
		const trimmed = relative.endsWith("/") ? relative.slice(0, -1) : relative;
		const slash = trimmed.lastIndexOf("/");
		return slash === -1 ? "" : trimmed.slice(0, slash + 1);
	}
}
