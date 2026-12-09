import { WorkspacesManagerContext } from "@contexts";
import { GitignoreReport, GitignoreSection, WSC_WORKSPACE_CONFIG_VERSION, WSCWorkspaceConfig } from "@types";
import { homedir } from "node:os";
import path from "node:path";
import { ManagedFileHeader } from "./GitignoreManager";
import { WorkspaceMarker } from "./TargetManager";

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

/**
 * Workspace configuration file name, inside the `.ws/` marker directory.
 */
export const WorkspaceConfigFile = "wsc.json";

/**
 * Local runtime state directory, inside `.ws/`, never versioned.
 */
export const WorkspaceStateDir = ".state";

/**
 * Workspace environment file, at the workspace root.
 */
export const WorkspaceEnvFile = ".env";

/**
 * Git ignore file name.
 */
export const GitignoreFile = ".gitignore";

/**
 * Rules WSC itself requires in the workspace root `.gitignore`.
 * Package manager rules come from its provider.
 */
export const WorkspaceGitignore: GitignoreSection = {
	title: "WSC: environment files",
	required: [{
		pattern: ".env",
		severity: "warning",
		reason: "environment files can hold secrets (passwords, tokens, keys): they would be committed and pushed to the remote"
	}, {
		pattern: ".env.*",
		severity: "warning",
		reason: "environment files can hold secrets (passwords, tokens, keys): they would be committed and pushed to the remote"
	}],
	recommended: []
};

/**
 * Common noise never worth versioning.
 */
export const CommonGitignore: GitignoreSection = {
	title: "OS, editors, logs",
	required: [],
	recommended: [
		".DS_Store",
		"Thumbs.db",
		"*.swp",
		"*~",
		"*.log"
	]
};

/**
 * Rules of `.ws/.gitignore`: WSC internal files only.
 */
export const WorkspaceStateGitignore: GitignoreSection = {
	title: "WSC: local runtime state",
	required: [{
		pattern: `${WorkspaceStateDir}/`,
		severity: "warning",
		reason: "local WSC runtime state is machine specific"
	}],
	recommended: []
};

/**
 * Workspace name: usable as a package name.
 */
const WorkspaceNamePattern = /^[a-z0-9][a-z0-9._-]*$/;

export type WSInitRequest = {
	/** Absolute workspace root. */
	root: string;
	name: string;
	/** Projects directory, relative to the workspace root. */
	projectsPath: string;
};

export type WSInitErrorCode =
	| "ws.init.forbidden.path"
	| "ws.init.outside.user.home"
	| "ws.init.invalid.name"
	| "ws.init.invalid.projects.path"
	| "ws.init.not.directory"
	| "ws.init.already.managed"
	| "ws.init.not.empty";

export type WSInitResult =
	| { ok: true; root: string; config: WSCWorkspaceConfig; created: string[] }
	| { ok: false; code: WSInitErrorCode; value: string };

export type WSCheckResult = {
	root: string;
	gitignore: GitignoreReport[];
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

	/**
	 * Initializes a new workspace.
	 *
	 * Never touches an existing non-empty directory: the root must be
	 * missing or empty. Validation happens entirely before any write.
	 *
	 * Creates:
	 * - <root>/.ws/wsc.json
	 * - <root>/.ws/.gitignore (excludes .state/)
	 * - <root>/.ws/.state/
	 * - <root>/.gitignore (WSC + package manager rules)
	 * - <root>/.env (empty, owner read/write only)
	 * - <root>/<projectsPath>/
	 * - package manager files (provider)
	 */
	public init(request: WSInitRequest): WSInitResult {
		const { fs, json, packageManager } = this._ctx.providers;
		const { gitignore } = this._ctx.managers;
		const root = path.resolve(request.root);

		// 1. Validation (no side effect)
		const pathCheck = this._checkPath(root);
		if (pathCheck !== true) return pathCheck;

		if (!WorkspaceNamePattern.test(request.name)) {
			return { ok: false, code: "ws.init.invalid.name", value: request.name };
		}

		const projectsDir = path.resolve(root, request.projectsPath);
		const projectsRelative = path.relative(root, projectsDir);
		if (
			projectsRelative === ""
			|| projectsRelative.startsWith("..")
			|| path.isAbsolute(projectsRelative)
			|| projectsRelative.split(path.sep)[0] === WorkspaceMarker
		) {
			return { ok: false, code: "ws.init.invalid.projects.path", value: request.projectsPath };
		}

		const rootExists = fs.exists(root);

		if (rootExists) {
			if (!fs.isDirectory(root)) {
				return { ok: false, code: "ws.init.not.directory", value: root };
			}
			if (fs.exists(path.join(root, WorkspaceMarker))) {
				return { ok: false, code: "ws.init.already.managed", value: root };
			}
			if (fs.readDir(root).length > 0) {
				return { ok: false, code: "ws.init.not.empty", value: root };
			}
		}

		// 2. Creation
		const created: string[] = [];
		const wsDir = path.join(root, WorkspaceMarker);
		const stateDir = path.join(wsDir, WorkspaceStateDir);
		const configFile = path.join(wsDir, WorkspaceConfigFile);
		const stateGitignoreFile = path.join(wsDir, GitignoreFile);
		const rootGitignoreFile = path.join(root, GitignoreFile);
		const envFile = path.join(root, WorkspaceEnvFile);

		const config: WSCWorkspaceConfig = {
			version: WSC_WORKSPACE_CONFIG_VERSION,
			name: request.name,
			packageManager: packageManager.name,
			paths: {
				projects: projectsRelative.split(path.sep).join("/")
			}
		};

		fs.ensureDir(stateDir);
		if (!rootExists) created.push(root);
		created.push(wsDir, stateDir);

		json.write(configFile, config);
		created.push(configFile);

		gitignore.write(stateGitignoreFile, [WorkspaceStateGitignore]);
		created.push(stateGitignoreFile);

		gitignore.write(rootGitignoreFile, this._rootGitignoreSections());
		created.push(rootGitignoreFile);

		fs.writeText(envFile, `${ManagedFileHeader}\n# Workspace environment variables.\n`);
		fs.setMode(envFile, 0o600);
		created.push(envFile);

		fs.ensureDir(projectsDir);
		created.push(projectsDir);

		created.push(...packageManager.initWorkspace({
			root,
			name: config.name,
			projectsPath: config.paths.projects
		}));

		return { ok: true, root, config, created };
	}

	/**
	 * Checks the workspace health. Read only.
	 *
	 * For now: the `.gitignore` files WSC guarantees.
	 * - <root>/.gitignore: WSC + package manager required rules
	 * - <root>/.ws/.gitignore: WSC internal state
	 *
	 * The workspace configuration (.ws/wsc.json) is not validated yet.
	 */
	public check(workspaceRoot: string): WSCheckResult {
		const { gitignore } = this._ctx.managers;
		const root = path.resolve(workspaceRoot);

		return {
			root,
			gitignore: [
				gitignore.check(path.join(root, GitignoreFile), this._rootGitignoreSections()),
				gitignore.check(path.join(root, WorkspaceMarker, GitignoreFile), [WorkspaceStateGitignore])
			]
		};
	}

	private _rootGitignoreSections(): GitignoreSection[] {
		return [WorkspaceGitignore, this._ctx.providers.packageManager.gitignore, CommonGitignore];
	}

	private _checkPath(rootPath: string): WSInitResult | true {
		const normalized = path.resolve(rootPath);
		const home = path.resolve(homedir());

		const isForbidden = ForbiddenPaths.some((forbidden) => {
			const f = path.resolve(forbidden);
			return normalized === f || normalized.startsWith(`${f}${path.sep}`);
		});

		if (isForbidden) {
			return { ok: false, code: "ws.init.forbidden.path", value: normalized };
		}

		if (normalized.startsWith("/home")) {
			const insideCurrentHome =
				normalized === home || normalized.startsWith(`${home}${path.sep}`);

			if (!insideCurrentHome) {
				return { ok: false, code: "ws.init.outside.user.home", value: normalized };
			}
		}

		return true;
	}

}
