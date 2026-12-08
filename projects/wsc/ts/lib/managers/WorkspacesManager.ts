import { WorkspacesManagerContext } from "@contexts";
import { homedir } from "node:os";
import path from "node:path";

export type WSInitCtx = {
	name: string;
	rootPath: string;
	configPath: string;
	projectsPath: string;
	sharedPath: string;
}

export const ForbiddenPaths = [
	"/",
	"/usr",
	"/etc",
	"/opt",
	"/bin",
	"/sbin",
	"/lib",
	"/lib64",
	"/var",
	"/boot",
	"/dev",
	"/proc",
	"/sys",
	"/run",
	"/tmp"
] as const;

export type WSInitResult =
	| { ok: true; rootPath: string; configPath: string }
	| {
		ok: false;
		code: "ws.init.forbidden.path" | "ws.init.outside.user.home"
	};

export class WorkspacesManager {
	private constructor(
		private readonly _ctx: WorkspacesManagerContext
	) { }

	public static create(ctx: WorkspacesManagerContext) {
		return new WorkspacesManager(ctx);
	}

	public static createTest(ctx: WorkspacesManagerContext) {
		return new WorkspacesManager(ctx);
	}

	public init(ctx: WSInitCtx): WSInitResult {
		// 0. Path is resolved in module directly

		// 1. check if path is valid
		const pathCheck = this._checkPath(ctx.rootPath);

		if (pathCheck !== true) {
			return pathCheck;
		}

		// 2. Check if path is empty or not created, etc
		if (this._ctx.providers.fs.exists(ctx.rootPath)) { }

		// 3. Create Base workspace config/management dir '<ws>/.ws/config.json'
		// TODO:
		// - ensure root dir
		// - verify empty
		// - ensure .ws
		// - write config.json

		return {
			ok: true,
			rootPath: ctx.rootPath,
			configPath: ctx.configPath,
		};
	}

	private _checkPath(rootPath: string): WSInitResult | true {
		const normalized = path.resolve(rootPath);
		const home = path.resolve(homedir());

		const isForbidden = ForbiddenPaths.some((forbidden) => {
			const f = path.resolve(forbidden);
			return normalized === f || normalized.startsWith(`${f}${path.sep}`);
		});

		if (isForbidden) {
			return {
				ok: false,
				code: "ws.init.forbidden.path",
				// message: "System paths are forbidden for workspace initialization.",
			};
		}

		if (normalized.startsWith("/home")) {
			const insideCurrentHome =
				normalized === home || normalized.startsWith(`${home}${path.sep}`);

			if (!insideCurrentHome) {
				return {
					ok: false,
					code: "ws.init.outside.user.home",
					// message: "Only the current user's home directory is allowed under /home.",
				};
			}
		}

		return true;
	}

}
