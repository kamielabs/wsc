import { WorkspacesManagerContext } from "@contexts";
import { isRecord, manifestIssue, ruleRefs } from "@helpers";
import {
	ForbiddenPaths,
	UsersHomeRoot,
	WorkspaceConfigFile,
	WorkspaceEnvFile,
	WorkspaceEnvMode,
	WorkspaceEnvTemplate,
	WorkspaceMarker,
	WorkspaceNamePattern,
	WorkspaceStateDir,
	WSC_WORKSPACE_CONFIG_VERSION
} from "@data";
import type { PackageManagerVersion } from "@providers/PackageManager";
import { WorkspaceConfigSchema } from "@schemas";
import {
	WSCheckResult,
	WSCWorkspaceConfig,
	WSInitRequest,
	WSInitResult,
	WSLoadResult,
	WSPinIssue
} from "@types";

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
	 * - <root>/.ws/<exclusion file> (excludes .state/, version control provider)
	 * - <root>/.ws/.state/
	 * - <root>/<exclusion file> (WSC + package manager exclusions)
	 * - <root>/.env (empty, owner read/write only)
	 * - <root>/<projectsPath>/
	 * - package manager files (provider)
	 */
	public init(request: WSInitRequest): WSInitResult {
		const { fs, json, packageManager, path } = this._ctx.providers;
		const { versionControl } = this._ctx.managers;
		const root = path.resolve(request.cwd, request.root);
		const name = request.name ?? path.basename(root);

		// 1. Validation (no side effect)
		if (!versionControl.supportsExclusions()) {
			return { ok: false, event: "versionControlExclusionsUnsupported", value: versionControl.name };
		}

		const pathCheck = this._checkPath(root);
		if (pathCheck !== true) return pathCheck;

		if (!WorkspaceNamePattern.test(name)) {
			return { ok: false, event: "workspaceInitInvalidName", value: name };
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

		const config: WSCWorkspaceConfig = {
			version: WSC_WORKSPACE_CONFIG_VERSION,
			name,
			packageManager: packageManager.name,
			versionControl: versionControl.name,
			paths: {
				projects: projectsRelative
			}
		};

		if (request.dryRun) {
			return { ok: true, root, config, pin: packageManager.pinFor(request.packageManagerVersion), created: [] };
		}

		// 2. Creation
		const created: string[] = [];
		const wsDir = path.join(root, WorkspaceMarker);
		const stateDir = path.join(wsDir, WorkspaceStateDir);
		const configFile = path.join(wsDir, WorkspaceConfigFile);
		const envFile = path.join(root, WorkspaceEnvFile);

		fs.ensureDir(stateDir);
		if (!rootExists) created.push(root);
		created.push(wsDir, stateDir);

		json.write(configFile, config);
		created.push(configFile);

		const exclusions = versionControl.initExclusions(root);
		if (exclusions.ok) created.push(...exclusions.created);

		fs.writeText(envFile, WorkspaceEnvTemplate);
		fs.setMode(envFile, WorkspaceEnvMode);
		created.push(envFile);

		fs.ensureDir(projectsDir);
		created.push(projectsDir);

		created.push(...packageManager.initWorkspace({
			root,
			name: config.name,
			projectsPath: config.paths.projects,
			version: request.packageManagerVersion
		}));

		return { ok: true, root, config, pin: packageManager.pinFor(request.packageManagerVersion), created };
	}

	/**
	 * Version of the package manager installed on the machine, the one a
	 * new workspace is pinned to. Run from the user home directory, so
	 * that no workspace pin interferes.
	 */
	public packageManagerVersion(): Promise<PackageManagerVersion> {
		const { packageManager, system } = this._ctx.providers;
		return packageManager.version(system.homeDir());
	}

	/**
	 * Checks the workspace health. Read only.
	 *
	 * - the version control exclusions WSC guarantees (VersionControlManager);
	 * - the root package manifest declares the workspace name and pins the
	 *   package manager;
	 * - every project (ProjectsManager.check);
	 * - the toolchain of the valid projects (ToolchainManager.check).
	 *
	 * The workspace configuration must have been validated with load() first.
	 */
	public check(workspaceRoot: string, config: WSCWorkspaceConfig): WSCheckResult {
		const { packageManager, path } = this._ctx.providers;
		const { projects, toolchain, versionControl } = this._ctx.managers;
		const root = path.resolve(workspaceRoot);

		const exclusions = versionControl.checkExclusions(root, config);
		if (!exclusions.ok) return exclusions;

		return {
			ok: true,
			root,
			exclusions: exclusions.reports,
			manifest: manifestIssue(packageManager, root, config.name, ruleRefs.workspaceName()),
			pin: this._pinIssue(root),
			projects: projects.check(root, config),
			toolchain: toolchain.check(root, config, projects.list(root, config).entries.flatMap((entry) =>
				entry.state === "ok" ? [{ path: entry.path, config: entry.config }] : []))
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
		const { json, path, validator } = this._ctx.providers;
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
		if (!isRecord(data)) {
			return { ok: false, event: "workspaceConfigInvalid", file, detail: "(root)" };
		}

		// Version first: another version may have another shape.
		if (data["version"] === undefined) {
			return { ok: false, event: "workspaceConfigInvalid", file, detail: "version" };
		}
		if (data["version"] !== WSC_WORKSPACE_CONFIG_VERSION) {
			return { ok: false, event: "workspaceConfigUnsupportedVersion", file, detail: JSON.stringify(data["version"]) };
		}

		const validated = validator.validate(WorkspaceConfigSchema, data);
		if (!validated.ok) {
			// Unknown keys first: the most likely cause (typo, other version).
			const issue = validated.issues.find((candidate) => candidate.kind === "unknown.key") ?? validated.issues[0];
			return {
				ok: false,
				event: issue?.kind === "unknown.key" ? "workspaceConfigUnknownKey" : "workspaceConfigInvalid",
				file,
				detail: issue === undefined || issue.path === "" ? "(root)" : issue.path
			};
		}

		// Contextual rule: projects directory normalized, inside the root, outside .ws/.
		const config = validated.value;
		if (this._projectsRelative(root, config.paths.projects) !== config.paths.projects) {
			return { ok: false, event: "workspaceConfigInvalid", file, detail: "paths.projects" };
		}

		// Contextual rule: overrides name builtin root exclusions, custom ones do not, no duplicates.
		const exclusionsIssue = this._ctx.managers.versionControl.exclusionsIssue(config.exclusions);
		if (exclusionsIssue !== undefined) {
			return { ok: false, event: "workspaceConfigInvalid", file, detail: exclusionsIssue };
		}

		// Contextual rule: overridden rules exist (a well formed id may name no rule).
		const rulesIssue = this._ctx.managers.rules.overridesIssue(root, config);
		if (rulesIssue !== undefined) {
			return { ok: false, event: "workspaceConfigInvalid", file, detail: rulesIssue };
		}

		return { ok: true, root, file, config };
	}

	/**
	 * Normalized projects path ("/" separated, relative to the root),
	 * or undefined when it is not a strict sub-directory of the root
	 * or when it lies inside `.ws/`.
	 */
	private _projectsRelative(root: string, projectsPath: string): string | undefined {
		const { path } = this._ctx.providers;
		const projectsDir = path.resolve(root, projectsPath);
		const relative = path.relative(root, projectsDir);

		if (
			relative === ""
			|| !path.contains(root, projectsDir)
			|| path.segments(relative)[0] === WorkspaceMarker
		) {
			return undefined;
		}

		return path.toPortable(relative);
	}

	private _checkPath(rootPath: string): WSInitResult | true {
		const { path, system } = this._ctx.providers;
		const normalized = path.resolve(rootPath);

		// The filesystem root is forbidden itself only, other system paths with their content.
		const isForbidden = ForbiddenPaths.some((entry) => {
			const forbidden = path.resolve(entry);
			const isFilesystemRoot = path.dirname(forbidden) === forbidden;
			return normalized === forbidden || (!isFilesystemRoot && path.contains(forbidden, normalized));
		});
		if (isForbidden) {
			return { ok: false, event: "workspaceInitForbiddenPath", value: normalized };
		}

		if (path.contains(UsersHomeRoot, normalized) && !path.contains(system.homeDir(), normalized)) {
			return { ok: false, event: "workspaceInitOutsideHome", value: normalized };
		}

		return true;
	}


	/**
	 * Package manager pin of the root manifest. An unreadable manifest is
	 * already reported by the manifest name check.
	 */
	private _pinIssue(root: string): WSPinIssue | undefined {
		const { packageManager } = this._ctx.providers;
		const read = packageManager.pin(root);
		if (!read.ok) return undefined;

		if (read.pin === undefined) {
			return { kind: "missing", file: packageManager.manifestFile, packageManager: packageManager.name, rule: ruleRefs.workspacePin() };
		}
		if (!read.pin.startsWith(`${packageManager.name}@`)) {
			return { kind: "otherManager", file: packageManager.manifestFile, packageManager: packageManager.name, pin: read.pin };
		}
		return undefined;
	}
}
