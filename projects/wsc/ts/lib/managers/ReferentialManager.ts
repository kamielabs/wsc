import { ReferentialManagerContext } from "@contexts";
import {
	BaseReferential,
	ProjectConceptIds,
	ProjectConcepts,
	ProjectRootPart,
	Referentials,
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
	ReferentialEntry,
	ReferentialEntryOfType,
	ReferentialFailure,
	ReferentialFileId,
	ReferentialFileValues,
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
 * each model file, by file entry name (undefined: absent, counted as empty).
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
 * 1. the entries of every table (ReferentialHelpers.readEntries): their type is
 *    read from their name there, once; a mistake in a table stops the read
 *    (ReferentialTableFailure: a WSC bug, never the workspace),
 * 2. the directories of each scope: the target workspace root; then each
 *    direct sub-directory of the projects directory holding the project
 *    marker (the others are listed as unmanaged),
 * 3. in each scope directory, each model file of its scope (a file entry
 *    holding key entries), in table order: absent (whenAbsent), then its own
 *    checks (exists, json, knownKeys),
 * 4. then each of its key entries: absent (whenAbsent), then its checks in
 *    order (ReferentialChecks, one helper per kind).
 * The first failing entry stops the read (ReferentialFailure: its name, where,
 * why): the following phases need a whole model.
 *
 * A new entry is data only: it is read and checked without code. Only the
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
	 * The schema each model file is validated with, once its entries passed (format documented on the type).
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
	 * @param target - Absolute workspace root (the directory of the scope workspace).
	 */
	public read(target: string): ReferentialReadResult {
		const workspaceRoot = this._ctx.providers.path.resolve(target);

		// 1. The tables: what WSC knows, verified before reading anything with it
		const tables = ReferentialHelpers.readEntries(Referentials);
		if (!tables.ok) return tables;
		const { entries } = tables;

		// 2. Scope workspace: its directory is the target
		const workspace = this._readScopeModel(entries, "workspace", ScopeModelFiles.workspace, workspaceRoot, workspaceRoot);
		if (!workspace.ok) return workspace;

		// 3. Scope project: its directories, then each one
		const projectDirs = this._listProjectDirs(workspaceRoot);
		if (!projectDirs.ok) return projectDirs;

		const filesRead = [...workspace.filesRead];
		const projects: WSCReferentialProject[] = [];
		for (const projectDir of projectDirs.projectDirs) {
			const project = this._readProject(entries, workspaceRoot, projectDir);
			if (!project.ok) return project;
			filesRead.push(...project.filesRead);
			projects.push(project.project);
		}

		return {
			ok: true,
			referential: {
				root: workspaceRoot,
				entries,
				files: filesRead,
				contents: this._contents(entries, "workspace", workspace.values),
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
	 * checked with the key entries of .ws/wsc.json (a directory name that is
	 * not a valid workspace name is refused). Nothing is written here:
	 * writing .ws/wsc.json is an operation of the plan.
	 */
	public newWorkspace(root: string): ReferentialNewResult {
		const tables = ReferentialHelpers.readEntries(Referentials);
		if (!tables.ok) return tables;
		const { entries } = tables;

		const { path } = this._ctx.providers;
		const workspaceRoot = path.resolve(root);
		const configFile = ScopeModelFiles.workspace.config;
		const config: WSCWorkspaceConfig = {
			version: WSC_WORKSPACE_CONFIG_VERSION,
			name: path.basename(workspaceRoot),
			features: []
		};

		const checked = this._checkKeys(entries, configFile, { ...config }, config.name);
		if (!checked.ok) {
			return { ok: false, event: "workspaceInitInvalidName", value: config.name, problem: checked.problem };
		}

		return {
			ok: true,
			referential: {
				root: workspaceRoot,
				entries,
				files: [],
				contents: { [configFile]: config },
				workspace: {
					file: this._resolveEntryPath(workspaceRoot, BaseReferential.base[configFile].path),
					config,
					rules: this._rules(this._resolveEntryPath(workspaceRoot, BaseReferential.base[ScopeModelFiles.workspace.rules].path), undefined)
				},
				projectsDir: this._resolveEntryPath(workspaceRoot, BaseReferential.base[ReferentialScopes.project.base.dir].path),
				projects: [],
				unmanaged: []
			}
		};
	}

	/**
	 * The directories of the scope project: each direct sub-directory of the
	 * projects directory (entry projects.Dir) holding the project marker (entry
	 * projectConfig.Dir); the others are unmanaged.
	 * The projects directory itself is a dir entry of the workspace: absent = no
	 * project, another kind on disk = its entry fails.
	 */
	private _listProjectDirs(workspaceRoot: string): { ok: true; projectsDir: string; projectDirs: string[]; unmanagedDirs: string[] } | ReferentialFailure {
		const { fs, path } = this._ctx.providers;
		const scope = ReferentialScopes.project;
		const projectsDir = this._resolveEntryPath(workspaceRoot, BaseReferential.base[scope.base.dir].path);
		const marker = BaseReferential.base[scope.marker].path;

		if (!fs.exists(projectsDir)) return { ok: true, projectsDir, projectDirs: [], unmanagedDirs: [] };
		const kind = ReferentialChecks.exists("dir", fs.isDirectory(projectsDir) ? "directory" : "file");
		if (!kind.ok) return this._failure(workspaceRoot, scope.base.dir, projectsDir, kind.problem);

		const projectDirs: string[] = [];
		const unmanagedDirs: string[] = [];
		const names = fs.readDir(projectsDir).filter((name) => fs.isDirectory(path.join(projectsDir, name))).sort();
		for (const name of names) {
			const dir = path.join(projectsDir, name);
			if (fs.exists(this._resolveEntryPath(dir, marker))) projectDirs.push(dir);
			else unmanagedDirs.push(dir);
		}
		return { ok: true, projectsDir, projectDirs, unmanagedDirs };
	}

	/**
	 * The model of one scope directory: its model files read and checked by
	 * their entries (_readModelFiles), then the two the app uses validated with
	 * their schema: config (always present) and rules (absent = no override).
	 *
	 * @param modelFileIds - The model files of the scope, from @data ScopeModelFiles
	 *   (ScopeModelFiles.workspace or ScopeModelFiles.project): given by the caller so
	 *   that the type of config follows the scope (WSCWorkspaceConfig, WSCProjectConfig).
	 */
	private _readScopeModel<ConfigId extends ReferentialFileId>(
		entries: readonly ReferentialEntry[],
		scope: ReferentialScopeId,
		modelFileIds: { config: ConfigId; rules: ReferentialRulesFileId },
		workspaceRoot: string,
		scopeDir: string
	): ScopeModelRead<ReferentialFileValues[ConfigId]> | ReferentialFailure {
		const modelFiles = this._readModelFiles(entries, scope, workspaceRoot, scopeDir);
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
	 * The model files of one scope directory (the file entries of the scope
	 * holding key entries), in table order, each read and checked by its entries.
	 * The directory name is the one a name must equal (equalsDirName).
	 * Returns their values and every file read (provenance for the traces).
	 */
	private _readModelFiles(entries: readonly ReferentialEntry[], scope: ReferentialScopeId, workspaceRoot: string, scopeDir: string): { ok: true; values: ModelFileValues; filesRead: WSCReferentialFile[] } | ReferentialFailure {
		const values: ModelFileValues = {};
		const filesRead: WSCReferentialFile[] = [];
		const dirName = this._ctx.providers.path.basename(scopeDir);

		for (const entry of ReferentialHelpers.getFilteredEntries(entries, { declarer: "base", scope, type: "file", withKeys: true })) {
			const read = this._readFile(entries, entry, workspaceRoot, scopeDir, dirName);
			if (!read.ok) return read;
			values[entry.name] = read.value;
			filesRead.push(read.fileRead);
		}
		return { ok: true, values, filesRead };
	}

	/**
	 * A project: the model of its directory, then turned into its types.
	 */
	private _readProject(entries: readonly ReferentialEntry[], workspaceRoot: string, projectDir: string): { ok: true; project: WSCReferentialProject; filesRead: WSCReferentialFile[] } | ReferentialFailure {
		const model = this._readScopeModel(entries, "project", ScopeModelFiles.project, workspaceRoot, projectDir);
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
	 * Reads one model file of a scope directory, by its file entry.
	 *
	 * - absent: whenAbsent "missing" → failure; "empty" → value undefined (counts as empty),
	 * - present: the checks of its file entry, in order, then its key entries.
	 * Returns the value and the file read (found or not).
	 */
	private _readFile(
		entries: readonly ReferentialEntry[],
		entry: ReferentialEntryOfType<"file">,
		workspaceRoot: string,
		scopeDir: string,
		dirName: string
	): { ok: true; value: unknown; fileRead: WSCReferentialFile } | ReferentialFailure {
		const { fs, json } = this._ctx.providers;
		const file = this._resolveEntryPath(scopeDir, entry.path);

		if (!fs.exists(file)) {
			if (entry.whenAbsent === "missing") return this._failure(workspaceRoot, entry.name, file, { kind: "absent" });
			return { ok: true, value: undefined, fileRead: { entry: entry.name, file, found: false } };
		}

		// The file entry's own checks, in table order
		let content: Readonly<Record<string, unknown>> | undefined;
		for (const check of entry.check) {
			switch (check.kind) {
				case "exists": {
					const kind = ReferentialChecks.exists("file", fs.isDirectory(file) ? "directory" : "file");
					if (!kind.ok) return this._failure(workspaceRoot, entry.name, file, kind.problem);
					break;
				}
				case "json": {
					const read = json.parse(file);
					if (!read.ok) return this._failure(workspaceRoot, entry.name, file, { kind: "invalidJson" });
					const shape = ReferentialChecks.json(read.value);
					if (!shape.ok) return this._failure(workspaceRoot, entry.name, file, shape.problem);
					content = shape.object;
					break;
				}
				case "knownKeys": {
					if (content === undefined) return this._failure(workspaceRoot, entry.name, file, { kind: "notObject" });
					const known = ReferentialHelpers.getFilteredEntries(entries, { type: "key", file: entry.name }).flatMap((key) => key.keys.slice(0, 1));
					const keys = ReferentialChecks.knownKeys(content, known);
					if (!keys.ok) return this._failure(workspaceRoot, entry.name, file, keys.problem);
					break;
				}
				// Compared to what WSC wants, by the plan
				case "sameContent":
					break;
				// Checks of a key, refused on a file when the tables are read (@data ReferentialCheckTypes)
				case "equals":
				case "equalsDirName":
				case "pattern":
				case "memberOf":
				case "unique":
				case "ruleKnown":
					break;
			}
		}

		// Its key entries, in table order
		if (content === undefined) return this._failure(workspaceRoot, entry.name, file, { kind: "notObject" });
		const keys = this._checkKeys(entries, entry.name, content, dirName);
		if (!keys.ok) return this._failure(workspaceRoot, keys.rule, file, keys.problem, keys.key);

		return { ok: true, value: content, fileRead: { entry: entry.name, file, found: true } };
	}

	/**
	 * The key entries of a file entry on a JSON object: absent (whenAbsent),
	 * then each check in order. The first failure: its entry, key and problem.
	 */
	private _checkKeys(
		entries: readonly ReferentialEntry[],
		fileName: string,
		value: Readonly<Record<string, unknown>>,
		dirName: string
	): { ok: true } | { ok: false; rule: string; key: string; problem: ReferentialProblem } {
		for (const entry of ReferentialHelpers.getFilteredEntries(entries, { type: "key", file: fileName })) {
			const key = entry.keys.join("#");
			const found = this._getKeyValue(value, entry.keys);

			if (found === undefined) {
				if (entry.whenAbsent === "missing") return { ok: false, rule: entry.name, key, problem: { kind: "absent" } };
				continue;
			}

			for (const check of entry.check) {
				const result = ReferentialChecks.key(check, found, { dirName, file: value, entries });
				if (!result.ok) return { ok: false, rule: entry.name, key, problem: result.problem };
			}
		}
		return { ok: true };
	}

	/**
	 * The value of a key, one level after the other (["scripts", "lint"] =
	 * scripts.lint). undefined: absent, a level that holds no object included.
	 */
	private _getKeyValue(value: Readonly<Record<string, unknown>>, keys: readonly string[]): unknown {
		let found: unknown = value;
		for (const key of keys) {
			if (!isRecord(found)) return undefined;
			found = found[key];
		}
		return found;
	}

	/**
	 * A checked model file validated with its schema, which turns it into its
	 * type. Its entries already passed: the schema cannot fail; if it does, an entry
	 * is missing in the table (tableIncomplete).
	 * value undefined: the file is absent, which counts as empty (whenAbsent "empty").
	 */
	private _validateFileSchema<Id extends ReferentialFileId>(
		workspaceRoot: string,
		scopeDir: string,
		id: Id,
		values: ModelFileValues
	): { ok: true; file: string; value: ReferentialFileValues[Id] | undefined } | ReferentialFailure {
		const file = this._resolveEntryPath(scopeDir, BaseReferential.base[id].path);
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
	 * its entry here too, so that the type says "present" without a guard in the flow.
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
	 * What WSC writes for each managed file of a scope directory, by file entry
	 * name: the value read (the next phases compare the disk to it by meaning).
	 */
	private _contents(entries: readonly ReferentialEntry[], scope: ReferentialScopeId, values: ModelFileValues): Record<string, unknown> {
		const contents: Record<string, unknown> = {};
		for (const entry of ReferentialHelpers.getFilteredEntries(entries, { declarer: "base", scope, type: "file", managed: true })) {
			const value = values[entry.name];
			if (value !== undefined) contents[entry.name] = value;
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

	/** Absolute path of an entry path in a scope directory (the path is relative to it; a trailing "/" dropped). */
	private _resolveEntryPath(scopeDir: string, entryPath: string): string {
		return this._ctx.providers.path.join(scopeDir, entryPath.replace(/\/$/, ""));
	}

	/**
	 * The failure of an entry: where, relative to the workspace root, with the
	 * key inside the file ("projects/app/.pj/project.json#name").
	 */
	private _failure(workspaceRoot: string, rule: string, file: string, problem: ReferentialProblem, key = ""): ReferentialFailure {
		const relative = this._ctx.providers.path.relative(workspaceRoot, file);
		return { ok: false, event: "referentialEntryFailed", rule, path: key === "" ? relative : `${relative}#${key}`, problem };
	}
}
