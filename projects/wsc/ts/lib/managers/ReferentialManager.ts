import { ReferentialManagerContext } from "@contexts";
import {
	BaseReferential,
	ProjectConceptIds,
	ProjectConcepts,
	ProjectRootPart,
	ReferentialScopes,
	ScopeModelFiles,
	WSC_WORKSPACE_CONFIG_VERSION
} from "@data";
import {
	isRecord,
	ReferentialChecks,
	ReferentialHelpers
} from "@helpers";
import type { ValidatorSchema } from "@providers/Validator";
import {
	ProjectConfigSchema,
	RulesConfigSchema,
	WorkspaceConfigSchema
} from "@schemas";
import {
	ProjectConceptId,
	ReferentialFailure,
	ReferentialFileId,
	ReferentialFileValues,
	ReferentialLineOfType,
	ReferentialNewResult,
	ReferentialProblem,
	ReferentialReadResult,
	ReferentialRulesFileId,
	ReferentialScopeId,
	WSCConceptValue,
	WSCProjectConfig,
	WSCReferentialFile,
	WSCReferentialProject,
	WSCRuleOverrides,
	WSCRulesConfig,
	WSCWorkspaceConfig
} from "@types";

/**
 * What the model files of one scope directory gave: the checked value of
 * each model file, by file line name (undefined: absent, counted as empty).
 */
type ModelFileValues = Record<string, unknown>;

/**
 * The model of one scope directory: its config (always present), its rules
 * (undefined: absent, no override), every model file value and every file read.
 */
type ScopeModelRead<Config> = {
	ok: true;
	config: { file: string; value: Config };
	rules: { file: string; value: WSCRulesConfig | undefined };
	values: ModelFileValues;
	filesRead: WSCReferentialFile[];
};

/**
 * Phase "referential": reads what WSC knows about a workspace, once, or
 * builds a new one in memory (ws init). Read only, never writes.
 *
 * Everything it reads, and every rule of what it reads, comes from the table
 * (@data BaseReferential) and its scopes (@data ReferentialScopes):
 * 1. the directories of each scope: the target workspace root; then each
 *    direct sub-directory of the projects directory holding the project
 *    marker (the others are listed as unmanaged),
 * 2. in each scope directory, each model file of its scope (a file line
 *    holding prop lines), in table order: absent (whenAbsent), its own checks
 *    (exists, json: a JSON object holding only the keys of its prop lines),
 * 3. then each of its prop lines: absent (whenAbsent), then its checks in
 *    order (ReferentialChecks, one helper per kind).
 * The first failing line stops the read (ReferentialFailure: its name, where,
 * why): the following phases need a whole model.
 *
 * A new line is data only: it is read and checked without code. Only the
 * typed assembly (_readScopeModel, with @data ScopeModelFiles) names the
 * model files the app uses (config, rules), through their schema.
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
	 * The schema each model file is validated with, once its lines passed (format documented on the type).
	 */
	private static readonly _schemas: { [Id in ReferentialFileId]: ValidatorSchema<ReferentialFileValues[Id]> } = {
		workspaceConfigFile: WorkspaceConfigSchema,
		workspaceRulesFile: RulesConfigSchema,
		projectConfigFile: ProjectConfigSchema,
		projectRulesFile: RulesConfigSchema
	};

	/**
	 * Reads the referential of a workspace.
	 *
	 * @param target - Absolute workspace root (the directory of the scope workspace).
	 */
	public read(target: string): ReferentialReadResult {
		const workspaceRoot = this._ctx.providers.path.resolve(target);

		// 1. Scope workspace: its directory is the target
		const workspace = this._readScopeModel("workspace", ScopeModelFiles.workspace, workspaceRoot, workspaceRoot);
		if (!workspace.ok) return workspace;

		// 2. Scope project: its directories, then each one
		const projectDirs = this._listProjectDirs(workspaceRoot);
		if (!projectDirs.ok) return projectDirs;

		const filesRead = [...workspace.filesRead];
		const projects: WSCReferentialProject[] = [];
		for (const projectDir of projectDirs.projectDirs) {
			const project = this._readProject(workspaceRoot, projectDir);
			if (!project.ok) return project;
			filesRead.push(...project.filesRead);
			projects.push(project.project);
		}

		return {
			ok: true,
			referential: {
				root: workspaceRoot,
				files: filesRead,
				contents: this._contents("workspace", workspace.values),
				workspace: {
					file: workspace.config.file,
					config: workspace.config.value,
					rules: this._rules(workspace.rules.file, workspace.rules.value)
				},
				projectsDir: projectDirs.projectsDir,
				projects,
				unmanaged: projectDirs.unmanagedDirs
			}
		};
	}

	/**
	 * A new, empty referential for `root` (ws init): name = the directory
	 * name, no feature, no project, no rule override. Built in memory and
	 * checked with the prop lines of .ws/wsc.json (a directory name that is
	 * not a valid workspace name is refused). Nothing is written here:
	 * writing .ws/wsc.json is an operation of the plan.
	 */
	public newWorkspace(root: string): ReferentialNewResult {
		const { path } = this._ctx.providers;
		const workspaceRoot = path.resolve(root);
		const configFile = ScopeModelFiles.workspace.config;
		const config: WSCWorkspaceConfig = {
			version: WSC_WORKSPACE_CONFIG_VERSION,
			name: path.basename(workspaceRoot),
			features: []
		};

		const checked = this._checkProps(configFile, { ...config }, config.name);
		if (!checked.ok) {
			return { ok: false, event: "workspaceInitInvalidName", value: config.name, problem: checked.problem };
		}

		return {
			ok: true,
			referential: {
				root: workspaceRoot,
				files: [],
				contents: { [configFile]: config },
				workspace: {
					file: this._resolveLinePath(workspaceRoot, BaseReferential.lines[configFile].path),
					config,
					rules: this._rules(this._resolveLinePath(workspaceRoot, BaseReferential.lines[ScopeModelFiles.workspace.rules].path), undefined)
				},
				projectsDir: this._resolveLinePath(workspaceRoot, BaseReferential.lines[ReferentialScopes.project.base.line].path),
				projects: [],
				unmanaged: []
			}
		};
	}

	/**
	 * The directories of the scope project: each direct sub-directory of the
	 * projects directory (line projectsDir) holding the project marker (line
	 * projectConfigDir); the others are unmanaged.
	 * The projects directory itself is a dir line of the workspace: absent = no
	 * project, another kind on disk = its line fails.
	 */
	private _listProjectDirs(workspaceRoot: string): { ok: true; projectsDir: string; projectDirs: string[]; unmanagedDirs: string[] } | ReferentialFailure {
		const { fs, path } = this._ctx.providers;
		const scope = ReferentialScopes.project;
		const projectsDir = this._resolveLinePath(workspaceRoot, BaseReferential.lines[scope.base.line].path);
		const marker = BaseReferential.lines[scope.marker].path;

		if (!fs.exists(projectsDir)) return { ok: true, projectsDir, projectDirs: [], unmanagedDirs: [] };
		const kind = ReferentialChecks.exists("dir", fs.isDirectory(projectsDir) ? "directory" : "file");
		if (!kind.ok) return this._failure(workspaceRoot, scope.base.line, projectsDir, kind.problem);

		const projectDirs: string[] = [];
		const unmanagedDirs: string[] = [];
		const names = fs.readDir(projectsDir).filter((name) => fs.isDirectory(path.join(projectsDir, name))).sort();
		for (const name of names) {
			const dir = path.join(projectsDir, name);
			if (fs.exists(this._resolveLinePath(dir, marker))) projectDirs.push(dir);
			else unmanagedDirs.push(dir);
		}
		return { ok: true, projectsDir, projectDirs, unmanagedDirs };
	}

	/**
	 * The model of one scope directory: its model files read and checked by
	 * their lines (_readModelFiles), then the two the app uses validated with
	 * their schema: config (always present) and rules (absent = no override).
	 *
	 * @param modelFileIds - The model files of the scope, from @data ScopeModelFiles
	 *   (ScopeModelFiles.workspace or ScopeModelFiles.project): given by the caller so
	 *   that the type of config follows the scope (WSCWorkspaceConfig, WSCProjectConfig).
	 */
	private _readScopeModel<ConfigId extends ReferentialFileId>(
		scope: ReferentialScopeId,
		modelFileIds: { config: ConfigId; rules: ReferentialRulesFileId },
		workspaceRoot: string,
		scopeDir: string
	): ScopeModelRead<ReferentialFileValues[ConfigId]> | ReferentialFailure {
		const modelFiles = this._readModelFiles(scope, workspaceRoot, scopeDir);
		if (!modelFiles.ok) return modelFiles;

		const config = this._validateRequiredFileSchema(workspaceRoot, scopeDir, modelFileIds.config, modelFiles.values);
		if (!config.ok) return config;
		const rules = this._validateFileSchema(workspaceRoot, scopeDir, modelFileIds.rules, modelFiles.values);
		if (!rules.ok) return rules;

		return {
			ok: true,
			config,
			rules,
			values: modelFiles.values,
			filesRead: modelFiles.filesRead
		};
	}

	/**
	 * The model files of one scope directory (the file lines of the scope
	 * holding prop lines), in table order, each read and checked by its lines.
	 * The directory name is the one a name must equal (equalsDirName).
	 * Returns their values and every file read (provenance for the traces).
	 */
	private _readModelFiles(scope: ReferentialScopeId, workspaceRoot: string, scopeDir: string): { ok: true; values: ModelFileValues; filesRead: WSCReferentialFile[] } | ReferentialFailure {
		const values: ModelFileValues = {};
		const filesRead: WSCReferentialFile[] = [];
		const dirName = this._ctx.providers.path.basename(scopeDir);

		for (const line of ReferentialHelpers.getFilteredLines(BaseReferential, { scope, type: "file", withProps: true })) {
			const read = this._readFile(line, workspaceRoot, scopeDir, dirName);
			if (!read.ok) return read;
			values[line.name] = read.value;
			filesRead.push(read.fileRead);
		}
		return { ok: true, values, filesRead };
	}

	/**
	 * A project: the model of its directory, then turned into its types.
	 */
	private _readProject(workspaceRoot: string, projectDir: string): { ok: true; project: WSCReferentialProject; filesRead: WSCReferentialFile[] } | ReferentialFailure {
		const model = this._readScopeModel("project", ScopeModelFiles.project, workspaceRoot, projectDir);
		if (!model.ok) return model;
		const config = model.config.value;

		return {
			ok: true,
			filesRead: model.filesRead,
			project: {
				name: config.name,
				path: projectDir,
				file: model.config.file,
				config,
				rules: this._rules(model.rules.file, model.rules.value),
				parts: [{
					id: ProjectRootPart,
					dir: projectDir,
					ecosystem: config.ecosystem,
					language: config.language,
					concepts: this._concepts(config)
				}]
			}
		};
	}

	/**
	 * Reads one model file of a scope directory, by its file line.
	 *
	 * - absent: whenAbsent "missing" → failure; "empty" → value undefined (counts as empty),
	 * - present: the checks of its file line, in order (exists, json), then its prop lines.
	 * Returns the value and the file read (found or not).
	 */
	private _readFile(
		line: ReferentialLineOfType<"file">,
		workspaceRoot: string,
		scopeDir: string,
		dirName: string
	): { ok: true; value: unknown; fileRead: WSCReferentialFile } | ReferentialFailure {
		const { fs, json } = this._ctx.providers;
		const file = this._resolveLinePath(scopeDir, line.path);

		if (!fs.exists(file)) {
			if (line.whenAbsent === "missing") return this._failure(workspaceRoot, line.name, file, { kind: "absent" });
			return { ok: true, value: undefined, fileRead: { line: line.name, file, found: false } };
		}

		// The file line's own checks, in table order
		let parsed: unknown;
		for (const check of line.check) {
			switch (check.kind) {
				case "exists": {
					const kind = ReferentialChecks.exists("file", fs.isDirectory(file) ? "directory" : "file");
					if (!kind.ok) return this._failure(workspaceRoot, line.name, file, kind.problem);
					break;
				}
				case "json": {
					const read = json.parse(file);
					if (!read.ok) return this._failure(workspaceRoot, line.name, file, { kind: "invalidJson" });
					const keys = ReferentialHelpers.getFilteredLines(BaseReferential, { type: "prop", file: line.name }).map((prop) => prop.key);
					const shape = ReferentialChecks.json(read.value, keys);
					if (!shape.ok) return this._failure(workspaceRoot, line.name, file, shape.problem);
					parsed = read.value;
					break;
				}
				default:
					break;
			}
		}

		// Its prop lines, in table order
		if (!isRecord(parsed)) return this._failure(workspaceRoot, line.name, file, { kind: "notObject" });
		const props = this._checkProps(line.name, parsed, dirName);
		if (!props.ok) return this._failure(workspaceRoot, props.rule, file, props.problem, props.key);

		return { ok: true, value: parsed, fileRead: { line: line.name, file, found: true } };
	}

	/**
	 * The prop lines of a file line on a JSON object: absent (whenAbsent),
	 * then each check in order. The first failure: its line, key and problem.
	 */
	private _checkProps(
		fileName: string,
		value: Readonly<Record<string, unknown>>,
		dirName: string
	): { ok: true } | { ok: false; rule: string; key: string; problem: ReferentialProblem } {
		for (const prop of ReferentialHelpers.getFilteredLines(BaseReferential, { type: "prop", file: fileName })) {
			const found = value[prop.key];

			if (found === undefined) {
				if (prop.whenAbsent === "missing") return { ok: false, rule: prop.name, key: prop.key, problem: { kind: "absent" } };
				continue;
			}

			for (const check of prop.check) {
				const result = ReferentialChecks.prop(check, found, { dirName, file: value });
				if (!result.ok) return { ok: false, rule: prop.name, key: prop.key, problem: result.problem };
			}
		}
		return { ok: true };
	}

	/**
	 * A checked model file validated with its schema, which turns it into its
	 * type. Its lines already passed: the schema cannot fail; if it does, a line
	 * is missing in the table (tableIncomplete).
	 * value undefined: the file is absent, which counts as empty (whenAbsent "empty").
	 */
	private _validateFileSchema<Id extends ReferentialFileId>(
		workspaceRoot: string,
		scopeDir: string,
		id: Id,
		values: ModelFileValues
	): { ok: true; file: string; value: ReferentialFileValues[Id] | undefined } | ReferentialFailure {
		const file = this._resolveLinePath(scopeDir, BaseReferential.lines[id].path);
		const value = values[id];
		if (value === undefined) return { ok: true, file, value: undefined };

		const validated = this._ctx.providers.validator.validate(ReferentialManager._schemas[id], value);
		if (!validated.ok) {
			return this._failure(workspaceRoot, id, file, { kind: "tableIncomplete", detail: validated.issues.map((issue) => issue.path).join(", ") });
		}
		return { ok: true, file, value: validated.value };
	}

	/**
	 * _validateFileSchema for a model file that is always present (whenAbsent
	 * "missing" in the table): its value is never undefined. The absence is
	 * already refused when the file is read; it is turned into the failure of
	 * its line here too, so that the type says "present" without a guard in the flow.
	 */
	private _validateRequiredFileSchema<Id extends ReferentialFileId>(
		workspaceRoot: string,
		scopeDir: string,
		id: Id,
		values: ModelFileValues
	): { ok: true; file: string; value: ReferentialFileValues[Id] } | ReferentialFailure {
		const validated = this._validateFileSchema(workspaceRoot, scopeDir, id, values);
		if (!validated.ok) return validated;
		if (validated.value === undefined) return this._failure(workspaceRoot, id, validated.file, { kind: "absent" });
		return { ok: true, file: validated.file, value: validated.value };
	}

	/**
	 * What WSC writes for each managed file of a scope directory, by file line
	 * name: the value read (the next phases compare the disk to it by meaning).
	 */
	private _contents(scope: ReferentialScopeId, values: ModelFileValues): Record<string, unknown> {
		const contents: Record<string, unknown> = {};
		for (const line of ReferentialHelpers.getFilteredLines(BaseReferential, { scope, type: "file", managed: true })) {
			const value = values[line.name];
			if (value !== undefined) contents[line.name] = value;
		}
		return contents;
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
			severities: value?.severities ?? {}
		};
	}

	/** Absolute path of a line path in a scope directory (the path is relative to it; a trailing "/" dropped). */
	private _resolveLinePath(scopeDir: string, linePath: string): string {
		return this._ctx.providers.path.join(scopeDir, linePath.replace(/\/$/, ""));
	}

	/**
	 * The failure of a line: where, relative to the workspace root, with the
	 * key of a prop ("projects/app/.pj/project.json#name").
	 */
	private _failure(workspaceRoot: string, rule: string, file: string, problem: ReferentialProblem, key = ""): ReferentialFailure {
		const relative = this._ctx.providers.path.relative(workspaceRoot, file);
		return { ok: false, event: "referentialLineFailed", rule, path: key === "" ? relative : `${relative}#${key}`, problem };
	}
}
