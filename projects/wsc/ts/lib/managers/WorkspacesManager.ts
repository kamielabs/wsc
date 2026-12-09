import path from "node:path";
import { homedir } from "node:os";
import { WorkspacesManagerContext } from "@contexts";
import {
	CommonGitignore,
	ForbiddenPaths,
	GitignoreFile,
	PackageManagerNames,
	WorkspaceConfigFile,
	WorkspaceConfigKeys,
	WorkspaceConfigPathsKeys,
	WorkspaceEnvFile,
	WorkspaceEnvMode,
	WorkspaceEnvTemplate,
	WorkspaceGitignore,
	WorkspaceMarker,
	WorkspaceNamePattern,
	WorkspaceStateDir,
	WorkspaceStateGitignore,
	WSC_WORKSPACE_CONFIG_VERSION
} from "@data";
import { GitignoreSection, WSCheckResult, WSCWorkspaceConfig, WSInitRequest, WSInitResult, WSLoadResult } from "@types";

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
			return { ok: false, event: "workspaceInitInvalidName", value: request.name };
		}

		const projectsRelative = this._projectsRelative(root, request.projectsPath);
		if (projectsRelative === undefined) {
			return { ok: false, event: "workspaceInitInvalidProjectsPath", value: request.projectsPath };
		}
		const projectsDir = path.resolve(root, projectsRelative);

		const rootExists = fs.exists(root);

		if (rootExists) {
			if (!fs.isDirectory(root)) {
				return { ok: false, event: "workspaceInitNotDirectory", value: root };
			}
			if (fs.exists(path.join(root, WorkspaceMarker))) {
				return { ok: false, event: "workspaceInitAlreadyManaged", value: root };
			}
			if (fs.readDir(root).length > 0) {
				return { ok: false, event: "workspaceInitNotEmpty", value: root };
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
				projects: projectsRelative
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

		fs.writeText(envFile, WorkspaceEnvTemplate);
		fs.setMode(envFile, WorkspaceEnvMode);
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
	 * The workspace configuration must have been validated with load() first.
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

	/**
	 * Loads and strictly validates the workspace configuration (`.ws/wsc.json`).
	 * Read only.
	 *
	 * The file is entirely managed by WSC: any unknown key is an error.
	 * The workspace name is NOT compared to the directory name
	 * (renaming or moving a workspace must not break it).
	 */
	public load(workspaceRoot: string): WSLoadResult {
		const { json } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);
		const file = path.join(root, WorkspaceMarker, WorkspaceConfigFile);

		const parsed = json.parse(file);
		if (!parsed.ok) {
			return {
				ok: false,
				event: parsed.reason === "missing" ? "workspaceConfigMissing" : "workspaceConfigInvalidJson",
				file,
				detail: ""
			};
		}

		const data = parsed.value;
		if (!this._isRecord(data)) {
			return { ok: false, event: "workspaceConfigInvalid", file, detail: "(root)" };
		}

		// Version first: another version may have another shape.
		if (data["version"] === undefined) {
			return { ok: false, event: "workspaceConfigInvalid", file, detail: "version" };
		}
		if (data["version"] !== WSC_WORKSPACE_CONFIG_VERSION) {
			return { ok: false, event: "workspaceConfigUnsupportedVersion", file, detail: JSON.stringify(data["version"]) };
		}

		const unknownKey = this._unknownKey(data, WorkspaceConfigKeys);
		if (unknownKey !== undefined) {
			return { ok: false, event: "workspaceConfigUnknownKey", file, detail: unknownKey };
		}

		const name = data["name"];
		if (typeof name !== "string" || !WorkspaceNamePattern.test(name)) {
			return { ok: false, event: "workspaceConfigInvalid", file, detail: "name" };
		}

		const packageManager = PackageManagerNames.find((known) => known === data["packageManager"]);
		if (packageManager === undefined) {
			return { ok: false, event: "workspaceConfigInvalid", file, detail: "packageManager" };
		}

		const paths = data["paths"];
		if (!this._isRecord(paths)) {
			return { ok: false, event: "workspaceConfigInvalid", file, detail: "paths" };
		}

		const unknownPathsKey = this._unknownKey(paths, WorkspaceConfigPathsKeys);
		if (unknownPathsKey !== undefined) {
			return { ok: false, event: "workspaceConfigUnknownKey", file, detail: `paths.${unknownPathsKey}` };
		}

		const projects = paths["projects"];
		if (typeof projects !== "string" || this._projectsRelative(root, projects) !== projects) {
			return { ok: false, event: "workspaceConfigInvalid", file, detail: "paths.projects" };
		}

		return {
			ok: true,
			root,
			file,
			config: {
				version: WSC_WORKSPACE_CONFIG_VERSION,
				name,
				packageManager,
				paths: { projects }
			}
		};
	}

	private _rootGitignoreSections(): GitignoreSection[] {
		return [WorkspaceGitignore, this._ctx.providers.packageManager.gitignore, CommonGitignore];
	}

	/**
	 * Normalized projects path ("/" separated, relative to the root),
	 * or undefined when it is not a strict sub-directory of the root
	 * or when it lies inside `.ws/`.
	 */
	private _projectsRelative(root: string, projectsPath: string): string | undefined {
		const relative = path.relative(root, path.resolve(root, projectsPath));

		if (
			relative === ""
			|| relative.startsWith("..")
			|| path.isAbsolute(relative)
			|| relative.split(path.sep)[0] === WorkspaceMarker
		) {
			return undefined;
		}

		return relative.split(path.sep).join("/");
	}

	private _isRecord(value: unknown): value is Record<string, unknown> {
		return typeof value === "object" && value !== null && !Array.isArray(value);
	}

	/**
	 * First key of the object not listed as allowed, if any.
	 */
	private _unknownKey(data: Record<string, unknown>, allowed: readonly string[]): string | undefined {
		return Object.keys(data).find((key) => !allowed.includes(key));
	}

	private _checkPath(rootPath: string): WSInitResult | true {
		const normalized = path.resolve(rootPath);
		const home = path.resolve(homedir());

		const isForbidden = ForbiddenPaths.some((forbidden) => {
			const f = path.resolve(forbidden);
			return normalized === f || normalized.startsWith(`${f}${path.sep}`);
		});

		if (isForbidden) {
			return { ok: false, event: "workspaceInitForbiddenPath", value: normalized };
		}

		if (normalized.startsWith("/home")) {
			const insideCurrentHome =
				normalized === home || normalized.startsWith(`${home}${path.sep}`);

			if (!insideCurrentHome) {
				return { ok: false, event: "workspaceInitOutsideHome", value: normalized };
			}
		}

		return true;
	}

}
