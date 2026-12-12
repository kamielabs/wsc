import { ProjectsManagerContext } from "@contexts";
import { isRecord, manifestIssue, ruleRefs } from "@helpers";
import { ProjectConfigFile, ProjectMarker, ProjectNamePattern, ProjectTypes, WSC_PROJECT_CONFIG_VERSION } from "@data";
import { ProjectConfigSchema } from "@schemas";
import { PJCheckEntry, PJCheckResult, PJInitRequest, PJInitResult, PJListEntry, PJListResult, PJLoadResult, WSCProjectConfig, WSCWorkspaceConfig } from "@types";

/**
 * Projects of a workspace (`wsc projects`).
 *
 * Child of the workspace at business level: every method that needs the
 * workspace takes its root and configuration, loaded and validated by
 * WorkspacesManager.load() first.
 *
 * A project is a direct sub-directory of the workspace projects directory
 * (`paths.projects`) holding a `.pj/` marker.
 */
export class ProjectsManager {
	private constructor(
		private readonly _ctx: ProjectsManagerContext
	) { }

	public static create(ctx: ProjectsManagerContext) {
		return new ProjectsManager(ctx);
	}

	public static createTest(ctx: ProjectsManagerContext) {
		return new ProjectsManager(ctx);
	}

	/**
	 * Creates a new project in the workspace projects directory:
	 * `<projects>/<name>/`, which must be missing or empty.
	 *
	 * Validation happens entirely before any write. Creates:
	 * - <project>/.pj/project.json
	 * - package manager files (provider: package manifest, same name,
	 *   toolchain scripts given by the request)
	 */
	public init(workspaceRoot: string, config: WSCWorkspaceConfig, request: PJInitRequest): PJInitResult {
		const { fs, json, packageManager, path } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);
		const { name } = request;

		// 1. Validation (no side effect)
		if (!ProjectNamePattern.test(name)) {
			return { ok: false, event: "projectInitInvalidName", value: name };
		}

		const type = ProjectTypes.find((candidate) => candidate === request.type);
		if (type === undefined) {
			return { ok: false, event: "projectInitInvalidType", value: request.type };
		}

		const taken = this.list(root, config).entries.find((entry) => entry.state === "ok" && entry.config.name === name);
		if (taken !== undefined) {
			return { ok: false, event: "projectInitNameTaken", value: `${name} (${taken.path})` };
		}

		const projectRoot = path.resolve(root, config.paths.projects, name);
		const projectExists = fs.exists(projectRoot);
		if (projectExists) {
			if (!fs.isDirectory(projectRoot)) {
				return { ok: false, event: "projectInitNotDirectory", value: projectRoot };
			}
			if (fs.readDir(projectRoot).length > 0) {
				return { ok: false, event: "projectInitNotEmpty", value: projectRoot };
			}
		}

		const project: WSCProjectConfig = {
			version: WSC_PROJECT_CONFIG_VERSION,
			name,
			type
		};
		const relative = path.toPortable(path.relative(root, projectRoot));

		if (request.dryRun) {
			return { ok: true, root: projectRoot, path: relative, config: project, created: [] };
		}

		// 2. Creation
		const created: string[] = [];
		const marker = path.join(projectRoot, ProjectMarker);
		const file = path.join(marker, ProjectConfigFile);

		fs.ensureDir(marker);
		if (!projectExists) created.push(projectRoot);
		created.push(marker);

		json.write(file, project);
		created.push(file);

		created.push(...packageManager.initProject({ root: projectRoot, name, fields: request.fields, scripts: request.scripts }));

		for (const start of request.files) {
			const target = path.join(projectRoot, start.path);
			fs.ensureDir(path.dirname(target));
			fs.writeText(target, start.content);
			created.push(target);
		}

		return { ok: true, root: projectRoot, path: relative, config: project, created };
	}

	/**
	 * Checks the projects of the workspace. Read only.
	 *
	 * - every project (no `projectRoot`): every directory of the projects
	 *   directory; the ones without `.pj/` are reported as unmanaged;
	 * - one project (`projectRoot`, e.g. the target project).
	 *
	 * Errors per project: invalid configuration or duplicate name, location
	 * outside the projects directory, package manifest name different from
	 * the WSC name.
	 */
	public check(workspaceRoot: string, config: WSCWorkspaceConfig, projectRoot?: string): PJCheckResult {
		const { packageManager, path } = this._ctx.providers;
		const listed = this.list(workspaceRoot, config);
		const { root, projectsDir } = listed;

		const entries = projectRoot === undefined
			? listed.entries
			: listed.entries.filter((entry) => entry.path === path.toPortable(path.relative(root, path.resolve(projectRoot))));

		const projects: PJCheckEntry[] = entries.flatMap((entry): PJCheckEntry[] => {
			switch (entry.state) {
				case "unmanaged": return [];
				case "invalid": return [{ path: entry.path, issues: [{ kind: "invalid", issue: entry.issue }] }];
				case "ok": {
					const manifest = manifestIssue(packageManager, path.resolve(root, entry.path), entry.config.name, ruleRefs.projectName());
					return [{ path: entry.path, issues: manifest === undefined ? [] : [manifest] }];
				}
			}
		});

		// The target project is not a direct sub-directory of the projects directory.
		if (projectRoot !== undefined && entries.length === 0) {
			projects.push({
				path: path.toPortable(path.relative(root, path.resolve(projectRoot))),
				issues: [{ kind: "outside", projectsDir: path.toPortable(path.relative(root, projectsDir)) }]
			});
		}

		const unmanaged = projectRoot === undefined
			? listed.entries.filter((entry) => entry.state === "unmanaged").map((entry) => entry.path)
			: [];

		return { root, projectsDir, projects, unmanaged };
	}

	/**
	 * Lists every directory of the workspace projects directory. Read only.
	 *
	 * - ok: `.pj/project.json` is valid and its name is unique in the workspace;
	 * - invalid: `.pj/` exists but its configuration cannot be loaded,
	 *   or its name is already used by another project;
	 * - unmanaged: no `.pj/` (not a WSC project).
	 *
	 * Hidden directories are skipped. Entries are sorted by path.
	 */
	public list(workspaceRoot: string, config: WSCWorkspaceConfig): PJListResult {
		const { fs, path } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);
		const projectsDir = path.resolve(root, config.paths.projects);

		if (!fs.isDirectory(projectsDir)) {
			return { root, projectsDir, exists: false, entries: [] };
		}

		const dirs = fs.readDir(projectsDir)
			.filter((name) => !name.startsWith("."))
			.map((name) => path.join(projectsDir, name))
			.filter((dir) => fs.isDirectory(dir))
			.sort();

		const entries: PJListEntry[] = [];
		const names = new Map<string, string>();

		for (const dir of dirs) {
			const relative = path.toPortable(path.relative(root, dir));

			if (!fs.isDirectory(path.join(dir, ProjectMarker))) {
				entries.push({ state: "unmanaged", path: relative });
				continue;
			}

			const loaded = this.load(dir);
			if (!loaded.ok) {
				entries.push({ state: "invalid", path: relative, issue: { kind: "load", event: loaded.event, detail: loaded.detail } });
				continue;
			}

			const owner = names.get(loaded.config.name);
			if (owner !== undefined) {
				entries.push({ state: "invalid", path: relative, issue: { kind: "duplicateName", detail: owner } });
				continue;
			}

			names.set(loaded.config.name, relative);
			entries.push({ state: "ok", path: relative, config: loaded.config });
		}

		return { root, projectsDir, exists: true, entries };
	}

	/**
	 * Loads and strictly validates a project configuration (`.pj/project.json`).
	 * Read only.
	 *
	 * The file is entirely managed by WSC: any unknown key is an error.
	 * The project name is NOT compared to the directory name.
	 */
	public load(projectRoot: string): PJLoadResult {
		const { json, path, validator } = this._ctx.providers;
		const root = path.resolve(projectRoot);
		const file = path.join(root, ProjectMarker, ProjectConfigFile);

		const parsed = json.parse(file);
		if (!parsed.ok) {
			return {
				ok: false,
				event: parsed.reason === "missing" ? "projectConfigMissing" : "projectConfigInvalidJson",
				file,
				detail: ""
			};
		}

		const data = parsed.value;
		if (!isRecord(data)) {
			return { ok: false, event: "projectConfigInvalid", file, detail: "(root)" };
		}

		// Version first: another version may have another shape.
		if (data["version"] === undefined) {
			return { ok: false, event: "projectConfigInvalid", file, detail: "version" };
		}
		if (data["version"] !== WSC_PROJECT_CONFIG_VERSION) {
			return { ok: false, event: "projectConfigUnsupportedVersion", file, detail: JSON.stringify(data["version"]) };
		}

		const validated = validator.validate(ProjectConfigSchema, data);
		if (!validated.ok) {
			// Unknown keys first: the most likely cause (typo, other version).
			const issue = validated.issues.find((candidate) => candidate.kind === "unknown.key") ?? validated.issues[0];
			return {
				ok: false,
				event: issue?.kind === "unknown.key" ? "projectConfigUnknownKey" : "projectConfigInvalid",
				file,
				detail: issue === undefined || issue.path === "" ? "(root)" : issue.path
			};
		}

		return { ok: true, root, file, config: validated.value };
	}
}
