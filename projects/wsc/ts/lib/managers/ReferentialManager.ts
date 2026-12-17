import { ReferentialManagerContext } from "@contexts";
import {
	LanguageEcosystems,
	ProjectConceptIds,
	ProjectConcepts,
	ProjectMarker,
	ProjectRootPart,
	ProjectsDir,
	ReferentialFiles,
	WSC_WORKSPACE_CONFIG_VERSION,
	WorkspaceMarker
} from "@data";
import type { ValidatorSchema } from "@providers/Validator";
import { ProjectConfigSchema, RulesConfigSchema, WorkspaceConfigSchema } from "@schemas";
import {
	ProjectConceptId,
	ReferentialFailure,
	ReferentialFileId,
	ReferentialFileValues,
	ReferentialNewResult,
	ReferentialReadResult,
	WSCConceptValue,
	WSCProjectConfig,
	WSCReferentialFile,
	WSCReferentialProject,
	WSCRuleOverrides,
	WSCRulesConfig,
	WSCWorkspaceConfig
} from "@types";

/**
 * Phase "referential": reads what WSC knows about a workspace, once,
 * or builds a new one in memory (ws init).
 *
 * Sources, nothing else: the files of @data ReferentialFiles,
 * - workspace scope, in .ws/: wsc.json (absent = read fails), rules.json (absent = empty),
 * - project scope, in the .pj/ of each direct sub-directory of the projects
 *   directory holding one: project.json (absent = read fails), rules.json (absent = empty).
 *
 * The table says where each file is and what its absence means (_readFile);
 * the assembly of the referential and its meaning rules stay written here
 * in plain code: they are the WSC model, not a declaration.
 *
 * Read only, never writes. The first invalid file stops the read: the
 * following phases need a whole referential. Contextual invariants checked
 * here: project name = directory name, language of the declared ecosystem.
 * Whether a rule id exists, and its scope, is known from the providers
 * (later phases), not here.
 */
export class ReferentialManager {
	private constructor(
		private readonly _ctx: ReferentialManagerContext
	) { }

	public static create(ctx: ReferentialManagerContext): ReferentialManager {
		return new ReferentialManager(ctx);
	}

	public static createTest(ctx: ReferentialManagerContext): ReferentialManager {
		return new ReferentialManager(ctx);
	}

	/**
	 * The schema of each referential file (the format is documented on its type).
	 */
	private static readonly _schemas: { [Id in ReferentialFileId]: ValidatorSchema<ReferentialFileValues[Id]> } = {
		workspaceConfig: WorkspaceConfigSchema,
		workspaceRules: RulesConfigSchema,
		projectConfig: ProjectConfigSchema,
		projectRules: RulesConfigSchema
	};

	/**
	 * Reads the referential of a workspace.
	 *
	 * @param workspaceRoot - Absolute workspace root (holding .ws/).
	 */
	public read(workspaceRoot: string): ReferentialReadResult {
		const { fs, path } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);
		const workspaceDir = path.join(root, WorkspaceMarker);
		const files: WSCReferentialFile[] = [];

		// Workspace scope: .ws/wsc.json, then .ws/rules.json
		const workspace = this._readFile("workspaceConfig", workspaceDir, files);
		if (!workspace.ok) return workspace;
		if (workspace.value === undefined) return this._failure("referentialFileMissing", workspace.file, "");

		const workspaceRules = this._readFile("workspaceRules", workspaceDir, files);
		if (!workspaceRules.ok) return workspaceRules;

		// Projects: direct sub-directories of projects/ holding a .pj/
		const projectsDir = path.join(root, ProjectsDir);
		const projects: WSCReferentialProject[] = [];
		const unmanaged: string[] = [];

		if (fs.exists(projectsDir)) {
			if (!fs.isDirectory(projectsDir)) {
				return this._failure("referentialProjectsNotDirectory", projectsDir, ProjectsDir);
			}

			const names = fs.readDir(projectsDir)
				.filter((name) => fs.isDirectory(path.join(projectsDir, name)))
				.sort();

			for (const name of names) {
				const projectDir = path.join(projectsDir, name);
				if (!fs.exists(path.join(projectDir, ProjectMarker))) {
					unmanaged.push(projectDir);
					continue;
				}

				const project = this._readProject(projectDir, name, files);
				if (!project.ok) return project;
				projects.push(project.project);
			}
		}

		return {
			ok: true,
			referential: {
				root,
				files,
				workspace: {
					file: workspace.file,
					config: workspace.value,
					rules: this._rules(workspaceRules.file, workspaceRules.value)
				},
				projectsDir,
				projects,
				unmanaged
			}
		};
	}

	/**
	 * A new, empty referential for `root` (ws init): name = directory name
	 * when not given, no feature, no project, no rule override.
	 * Built in memory and validated with the .ws/wsc.json schema: nothing is
	 * written here, writing .ws/wsc.json is an operation of the plan.
	 */
	public newWorkspace(root: string, name: string | undefined): ReferentialNewResult {
		const { path, validator } = this._ctx.providers;
		const workspaceRoot = path.resolve(root);
		const workspaceDir = path.join(workspaceRoot, WorkspaceMarker);
		const config: WSCWorkspaceConfig = {
			version: WSC_WORKSPACE_CONFIG_VERSION,
			name: name ?? path.basename(workspaceRoot),
			features: []
		};

		if (!validator.validate(WorkspaceConfigSchema, config).ok) {
			return { ok: false, event: "workspaceInitInvalidName", value: config.name };
		}

		return {
			ok: true,
			referential: {
				root: workspaceRoot,
				files: [],
				workspace: {
					file: path.join(workspaceDir, ReferentialFiles.workspaceConfig.file),
					config,
					rules: this._rules(path.join(workspaceDir, ReferentialFiles.workspaceRules.file), undefined)
				},
				projectsDir: path.join(workspaceRoot, ProjectsDir),
				projects: [],
				unmanaged: []
			}
		};
	}

	/**
	 * Project scope: .pj/project.json, then .pj/rules.json, and the meaning
	 * rules of a project (name = directory name, language of the ecosystem).
	 */
	private _readProject(projectDir: string, dirName: string, files: WSCReferentialFile[]): { ok: true; project: WSCReferentialProject } | ReferentialFailure {
		const { path } = this._ctx.providers;
		const markerDir = path.join(projectDir, ProjectMarker);

		const config = this._readFile("projectConfig", markerDir, files);
		if (!config.ok) return config;
		if (config.value === undefined) return this._failure("referentialFileMissing", config.file, "");

		if (config.value.name !== dirName) {
			return this._failure("referentialProjectNameMismatch", config.file, config.value.name, dirName);
		}

		const ecosystem = LanguageEcosystems[config.value.language];
		if (ecosystem !== config.value.ecosystem) {
			return this._failure("referentialProjectLanguageMismatch", config.file, config.value.language, ecosystem);
		}

		const rules = this._readFile("projectRules", markerDir, files);
		if (!rules.ok) return rules;

		return {
			ok: true,
			project: {
				name: config.value.name,
				path: projectDir,
				file: config.file,
				config: config.value,
				rules: this._rules(rules.file, rules.value),
				parts: [{
					id: ProjectRootPart,
					dir: projectDir,
					ecosystem: config.value.ecosystem,
					language: config.value.language,
					concepts: this._concepts(config.value)
				}]
			}
		};
	}

	/**
	 * Concept instances of the single (root) part:
	 * language default < override of .pj/project.json.
	 */
	private _concepts(config: WSCProjectConfig): Record<ProjectConceptId, WSCConceptValue> {
		const value = (id: ProjectConceptId): WSCConceptValue => {
			const override = config.concepts?.[id];
			return override === undefined
				? { value: ProjectConcepts[id].defaults[config.language], source: "language" }
				: { value: override, source: "project" };
		};

		const [sources, distribution] = ProjectConceptIds;
		return {
			[sources]: value(sources),
			[distribution]: value(distribution)
		};
	}

	/**
	 * Rule overrides from a rules file. An absent file (undefined) and an
	 * absent key count as empty: no override.
	 */
	private _rules(file: string, value: WSCRulesConfig | undefined): WSCRuleOverrides {
		return {
			file,
			found: value !== undefined,
			severities: value?.severities ?? {},
			additions: value?.additions ?? {}
		};
	}

	/**
	 * Reads one referential file of @data ReferentialFiles, in `markerDir`
	 * (.ws/ or a .pj/), and records it in `files` (provenance).
	 *
	 * - absent: whenAbsent "missing" → read failure; "empty" → value undefined (counts as empty),
	 * - present: parsed then validated with its schema. Version first (another
	 *   version may have another shape), then unknown keys (the most likely
	 *   cause: typo, other version).
	 */
	private _readFile<Id extends ReferentialFileId>(
		id: Id,
		markerDir: string,
		files: WSCReferentialFile[]
	): { ok: true; file: string; value: ReferentialFileValues[Id] | undefined } | ReferentialFailure {
		const { json, path, validator } = this._ctx.providers;
		const spec = ReferentialFiles[id];
		const file = path.join(markerDir, spec.file);

		const parsed = json.parse(file);
		if (!parsed.ok && parsed.reason === "missing") {
			if (spec.whenAbsent === "missing") return this._failure("referentialFileMissing", file, "");
			files.push({ id, file, found: false, whenAbsent: spec.whenAbsent });
			return { ok: true, file, value: undefined };
		}
		if (!parsed.ok) {
			return this._failure("referentialFileInvalidJson", file, "");
		}

		const validated = validator.validate(ReferentialManager._schemas[id], parsed.value);
		if (validated.ok) {
			files.push({ id, file, found: true, whenAbsent: spec.whenAbsent });
			return { ok: true, file, value: validated.value };
		}

		const version = validated.issues.find((issue) => issue.path === "version");
		if (version !== undefined) {
			const data = parsed.value;
			const found = typeof data === "object" && data !== null && "version" in data ? JSON.stringify(data.version) : "none";
			return this._failure("referentialFileUnsupportedVersion", file, found);
		}

		const issue = validated.issues.find((candidate) => candidate.kind === "unknown.key") ?? validated.issues[0];
		return this._failure(
			issue?.kind === "unknown.key" ? "referentialFileUnknownKey" : "referentialFileInvalid",
			file,
			issue === undefined || issue.path === "" ? "(root)" : issue.path
		);
	}

	private _failure(event: ReferentialFailure["event"], file: string, detail: string, expected = ""): ReferentialFailure {
		return { ok: false, event, file, detail, expected };
	}
}
