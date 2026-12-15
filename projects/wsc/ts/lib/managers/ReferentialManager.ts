import { ReferentialManagerContext } from "@contexts";
import {
	LanguageEcosystems,
	ProjectConceptIds,
	ProjectConcepts,
	ProjectConfigFile,
	ProjectMarker,
	ProjectRootPart,
	ProjectRulesFile,
	ProjectsDir,
	WSC_WORKSPACE_CONFIG_VERSION,
	WorkspaceConfigFile,
	WorkspaceMarker,
	WorkspaceRulesFile
} from "@data";
import type { ValidatorSchema } from "@providers/Validator";
import { ProjectConfigSchema, RulesConfigSchema, WorkspaceConfigSchema } from "@schemas";
import {
	ProjectConceptId,
	ReferentialFailure,
	ReferentialNewResult,
	ReferentialReadResult,
	WSCConceptValue,
	WSCProjectConfig,
	WSCReferentialProject,
	WSCRuleOverrides,
	WSCWorkspaceConfig
} from "@types";

/**
 * Phase "referential": reads what WSC knows about a workspace, once,
 * or builds a new one in memory (ws init).
 *
 * Sources, nothing else:
 * - .ws/wsc.json (required) and .ws/rules.json (optional),
 * - for each direct sub-directory of the projects directory holding a
 *   project marker: .pj/project.json (required) and .pj/rules.json (optional).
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
	 * Reads the referential of a workspace.
	 *
	 * @param workspaceRoot - Absolute workspace root (holding .ws/).
	 */
	public read(workspaceRoot: string): ReferentialReadResult {
		const { fs, path } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);

		const workspaceFile = path.join(root, WorkspaceMarker, WorkspaceConfigFile);
		const workspace = this._readFile(workspaceFile, WorkspaceConfigSchema);
		if (!workspace.ok) return workspace;

		const workspaceRules = this._readRules(path.join(root, WorkspaceMarker, WorkspaceRulesFile));
		if (!workspaceRules.ok) return workspaceRules;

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

				const project = this._readProject(projectDir, name);
				if (!project.ok) return project;
				projects.push(project.project);
			}
		}

		return {
			ok: true,
			referential: {
				root,
				workspace: { file: workspaceFile, config: workspace.value, rules: workspaceRules.rules },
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
				workspace: {
					file: path.join(workspaceRoot, WorkspaceMarker, WorkspaceConfigFile),
					config,
					rules: {
						file: path.join(workspaceRoot, WorkspaceMarker, WorkspaceRulesFile),
						found: false,
						severities: {},
						additions: {}
					}
				},
				projectsDir: path.join(workspaceRoot, ProjectsDir),
				projects: [],
				unmanaged: []
			}
		};
	}

	private _readProject(projectDir: string, dirName: string): { ok: true; project: WSCReferentialProject } | ReferentialFailure {
		const { path } = this._ctx.providers;
		const file = path.join(projectDir, ProjectMarker, ProjectConfigFile);

		const config = this._readFile(file, ProjectConfigSchema);
		if (!config.ok) return config;

		if (config.value.name !== dirName) {
			return this._failure("referentialProjectNameMismatch", file, config.value.name, dirName);
		}

		const ecosystem = LanguageEcosystems[config.value.language];
		if (ecosystem !== config.value.ecosystem) {
			return this._failure("referentialProjectLanguageMismatch", file, config.value.language, ecosystem);
		}

		const rules = this._readRules(path.join(projectDir, ProjectMarker, ProjectRulesFile));
		if (!rules.ok) return rules;

		return {
			ok: true,
			project: {
				name: config.value.name,
				path: projectDir,
				file,
				config: config.value,
				rules: rules.rules,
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
	 * Optional rules file: missing = no override.
	 */
	private _readRules(file: string): { ok: true; rules: WSCRuleOverrides } | ReferentialFailure {
		if (!this._ctx.providers.json.exists(file)) {
			return { ok: true, rules: { file, found: false, severities: {}, additions: {} } };
		}

		const read = this._readFile(file, RulesConfigSchema);
		if (!read.ok) return read;

		return {
			ok: true,
			rules: {
				file,
				found: true,
				severities: read.value.severities ?? {},
				additions: read.value.additions ?? {}
			}
		};
	}

	/**
	 * Reads and validates a referential file.
	 * Version first (another version may have another shape),
	 * then unknown keys (the most likely cause: typo, other version).
	 */
	private _readFile<T>(file: string, schema: ValidatorSchema<T>): { ok: true; value: T } | ReferentialFailure {
		const parsed = this._ctx.providers.json.parse(file);
		if (!parsed.ok) {
			return this._failure(parsed.reason === "missing" ? "referentialFileMissing" : "referentialFileInvalidJson", file, "");
		}

		const validated = this._ctx.providers.validator.validate(schema, parsed.value);
		if (validated.ok) {
			return { ok: true, value: validated.value };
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
