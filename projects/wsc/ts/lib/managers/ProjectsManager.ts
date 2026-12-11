import { ProjectsManagerContext } from "@contexts";
import { isRecord } from "@helpers";
import { ProjectConfigFile, ProjectMarker, WSC_PROJECT_CONFIG_VERSION } from "@data";
import { ProjectConfigSchema } from "@schemas";
import { PJListEntry, PJListResult, PJLoadResult, WSCWorkspaceConfig } from "@types";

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
