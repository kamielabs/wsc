import { ReferentialManagerContext } from "@contexts";
import {
	BaseReferential,
	ProjectConceptIds,
	ProjectConcepts,
	ProjectRootPart,
	ReferentialScopes,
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
	ReferentialPathLine,
	ReferentialNewResult,
	ReferentialProblem,
	ReferentialReadResult,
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
 * What the lines of one instance of a scope gave: the checked value of each
 * model file, by file line name (undefined: absent, counted as empty).
 */
type InstanceValues = Record<string, unknown>;

/**
 * Phase "referential": reads what WSC knows about a workspace, once, or
 * builds a new one in memory (ws init). Read only, never writes.
 *
 * Everything it reads, and every rule of what it reads, comes from the table
 * (@data BaseReferential) and its scopes (@data ReferentialScopes):
 * 1. the instances of each scope: the target workspace; then each direct
 *    sub-directory of the base of the scope project holding its marker
 *    (the others are listed as unmanaged),
 * 2. on each instance, each model file of its scope (a file line holding
 *    prop lines), in table order: absent (whenAbsent), its own checks
 *    (exists, json: a JSON object holding only the keys of its prop lines),
 * 3. then each of its prop lines: absent (whenAbsent), then its checks in
 *    order (ReferentialChecks, one helper per kind).
 * The first failing line stops the read (ReferentialFailure: its name, where,
 * why): the following phases need a whole model.
 *
 * A new line is data only: it is read and checked without code. Only the
 * typed assembly below names the model files the app uses (config, rules),
 * through their schema (it turns a checked file into its type).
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
	 * The type each model file is turned into, once its lines passed (format documented on the type).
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
	 * @param workspaceRoot - Absolute workspace root (the instance of the scope workspace).
	 */
	public read(workspaceRoot: string): ReferentialReadResult {
		const { path } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);
		const files: WSCReferentialFile[] = [];

		// 1. Scope workspace: its instance is the target
		const workspace = this._readInstance("workspace", root, root, files);
		if (!workspace.ok) return workspace;
		const config = this._typed(root, root, "workspaceConfigFile", workspace.values);
		if (!config.ok) return config;
		const rules = this._typed(root, root, "workspaceRulesFile", workspace.values);
		if (!rules.ok) return rules;
		if (config.value === undefined) return this._failure(root, "workspaceConfigFile", config.file, { kind: "absent" });

		// 2. Scope project: its instances, then each one
		const instances = this._instances(root, "project");
		if (!instances.ok) return instances;

		const projects: WSCReferentialProject[] = [];
		for (const dir of instances.dirs) {
			const project = this._readProject(root, dir, files);
			if (!project.ok) return project;
			projects.push(project.project);
		}

		return {
			ok: true,
			referential: {
				root,
				files,
				contents: this._contents("workspace", workspace.values),
				workspace: {
					file: config.file,
					config: config.value,
					rules: this._rules(rules.file, rules.value)
				},
				projectsDir: instances.base,
				projects,
				unmanaged: instances.unmanaged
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
		const config: WSCWorkspaceConfig = {
			version: WSC_WORKSPACE_CONFIG_VERSION,
			name: path.basename(workspaceRoot),
			features: []
		};

		const checked = this._checkProps("workspaceConfigFile", { ...config }, config.name);
		if (!checked.ok) {
			return { ok: false, event: "workspaceInitInvalidName", value: config.name, problem: checked.problem };
		}

		return {
			ok: true,
			referential: {
				root: workspaceRoot,
				files: [],
				contents: { workspaceConfigFile: config },
				workspace: {
					file: this._absolute(workspaceRoot, BaseReferential.lines.workspaceConfigFile.path),
					config,
					rules: this._rules(this._absolute(workspaceRoot, BaseReferential.lines.workspaceRulesFile.path), undefined)
				},
				projectsDir: this._absolute(workspaceRoot, BaseReferential.lines[ReferentialScopes.project.base.line].path),
				projects: [],
				unmanaged: []
			}
		};
	}

	/**
	 * The instances of a scope based on the children of a dir line: each
	 * direct sub-directory holding the marker of the scope; the others are unmanaged.
	 * The base itself is a dir line of the workspace: absent = no instance,
	 * another kind on disk = its line fails.
	 */
	private _instances(root: string, scope: "project"): { ok: true; base: string; dirs: string[]; unmanaged: string[] } | ReferentialFailure {
		const { fs, path } = this._ctx.providers;
		const spec = ReferentialScopes[scope];
		const base = this._absolute(root, BaseReferential.lines[spec.base.line].path);
		const marker = BaseReferential.lines[spec.marker].path;

		if (!fs.exists(base)) return { ok: true, base, dirs: [], unmanaged: [] };
		const kind = ReferentialChecks.exists("dir", fs.isDirectory(base) ? "directory" : "file");
		if (!kind.ok) return this._failure(root, spec.base.line, base, kind.problem);

		const dirs: string[] = [];
		const unmanaged: string[] = [];
		const names = fs.readDir(base).filter((name) => fs.isDirectory(path.join(base, name))).sort();
		for (const name of names) {
			const dir = path.join(base, name);
			if (fs.exists(this._absolute(dir, marker))) dirs.push(dir);
			else unmanaged.push(dir);
		}
		return { ok: true, base, dirs, unmanaged };
	}

	/**
	 * One instance of a scope: each model file of the scope (a file line
	 * holding prop lines), in table order, read and checked by its lines.
	 * The directory name of the instance is the one its name must equal (equalsDirName).
	 */
	private _readInstance(scope: ReferentialScopeId, root: string, base: string, files: WSCReferentialFile[]): { ok: true; values: InstanceValues } | ReferentialFailure {
		const values: InstanceValues = {};
		const dirName = this._ctx.providers.path.basename(base);

		for (const line of ReferentialHelpers.pathLines(BaseReferential, scope)) {
			if (line.type !== "file" || ReferentialHelpers.propsOf(BaseReferential, line.name).length === 0) continue;
			const read = this._readFile(line, root, base, dirName, files);
			if (!read.ok) return read;
			values[line.name] = read.value;
		}
		return { ok: true, values };
	}

	/**
	 * A project: its instance read, then turned into its types.
	 */
	private _readProject(root: string, projectDir: string, files: WSCReferentialFile[]): { ok: true; project: WSCReferentialProject } | ReferentialFailure {
		const instance = this._readInstance("project", root, projectDir, files);
		if (!instance.ok) return instance;
		const config = this._typed(root, projectDir, "projectConfigFile", instance.values);
		if (!config.ok) return config;
		const rules = this._typed(root, projectDir, "projectRulesFile", instance.values);
		if (!rules.ok) return rules;
		if (config.value === undefined) return this._failure(root, "projectConfigFile", config.file, { kind: "absent" });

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
	 * Reads one model file of an instance, by its file line, and records it in
	 * `files` (provenance).
	 *
	 * - absent: whenAbsent "missing" → failure; "empty" → value undefined (counts as empty),
	 * - present: the checks of its file line, in order (exists, json), then its prop lines.
	 */
	private _readFile(
		line: Extract<ReferentialPathLine, { type: "file" }>,
		root: string,
		base: string,
		dirName: string,
		files: WSCReferentialFile[]
	): { ok: true; value: unknown } | ReferentialFailure {
		const { fs, json } = this._ctx.providers;
		const file = this._absolute(base, line.path);

		if (!fs.exists(file)) {
			if (line.whenAbsent === "missing") return this._failure(root, line.name, file, { kind: "absent" });
			files.push({ line: line.name, file, found: false });
			return { ok: true, value: undefined };
		}

		// The file line's own checks, in table order
		let parsed: unknown;
		for (const check of line.check) {
			switch (check.kind) {
				case "exists": {
					const kind = ReferentialChecks.exists("file", fs.isDirectory(file) ? "directory" : "file");
					if (!kind.ok) return this._failure(root, line.name, file, kind.problem);
					break;
				}
				case "json": {
					const read = json.parse(file);
					if (!read.ok) return this._failure(root, line.name, file, { kind: "invalidJson" });
					const keys = ReferentialHelpers.propsOf(BaseReferential, line.name).map((prop) => prop.key);
					const shape = ReferentialChecks.json(read.value, keys);
					if (!shape.ok) return this._failure(root, line.name, file, shape.problem);
					parsed = read.value;
					break;
				}
				default:
					break;
			}
		}

		// Its prop lines, in table order
		if (!isRecord(parsed)) return this._failure(root, line.name, file, { kind: "notObject" });
		const props = this._checkProps(line.name, parsed, dirName);
		if (!props.ok) return this._failure(root, props.rule, file, props.problem, props.key);

		files.push({ line: line.name, file, found: true });
		return { ok: true, value: parsed };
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
		for (const prop of ReferentialHelpers.propsOf(BaseReferential, fileName)) {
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
	 * A checked model file turned into its type (its schema cannot fail once
	 * every line passed; if it does, a line is missing in the table).
	 */
	private _typed<Id extends ReferentialFileId>(
		root: string,
		base: string,
		id: Id,
		values: InstanceValues
	): { ok: true; file: string; value: ReferentialFileValues[Id] | undefined } | ReferentialFailure {
		const file = this._absolute(base, BaseReferential.lines[id].path);
		const value = values[id];
		if (value === undefined) return { ok: true, file, value: undefined };

		const typed = this._ctx.providers.validator.validate(ReferentialManager._schemas[id], value);
		if (!typed.ok) {
			return this._failure(root, id, file, { kind: "tableIncomplete", detail: typed.issues.map((issue) => issue.path).join(", ") });
		}
		return { ok: true, file, value: typed.value };
	}

	/**
	 * What WSC writes for each managed file of an instance, by file line name:
	 * the value read (the next phases compare the disk to it by meaning).
	 */
	private _contents(scope: ReferentialScopeId, values: InstanceValues): Record<string, unknown> {
		const contents: Record<string, unknown> = {};
		for (const line of ReferentialHelpers.pathLines(BaseReferential, scope)) {
			const value = values[line.name];
			if (line.type === "file" && line.managed && value !== undefined) contents[line.name] = value;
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

	/** Absolute path of a line path (relative to the base of its scope; a trailing "/" dropped). */
	private _absolute(base: string, relative: string): string {
		return this._ctx.providers.path.join(base, relative.replace(/\/$/, ""));
	}

	/**
	 * The failure of a line: where, relative to the workspace root, with the
	 * key of a prop ("projects/app/.pj/project.json#name").
	 */
	private _failure(root: string, rule: string, file: string, problem: ReferentialProblem, key = ""): ReferentialFailure {
		const relative = this._ctx.providers.path.relative(root, file);
		return { ok: false, event: "referentialLineFailed", rule, path: key === "" ? relative : `${relative}#${key}`, problem };
	}
}
