import { ReferentialManagerContext } from "@contexts";
import {
	BaseReferential,
	ProjectConceptIds,
	ProjectConcepts,
	ProjectRootPart,
	WSC_WORKSPACE_CONFIG_VERSION
} from "@data";
import { isRecord, ReferentialChecks, ReferentialHelpers } from "@helpers";
import type { ValidatorSchema } from "@providers/Validator";
import { ProjectConfigSchema, RulesConfigSchema, WorkspaceConfigSchema } from "@schemas";
import {
	ProjectConceptId,
	ReferentialFailure,
	ReferentialFileId,
	ReferentialFileValues,
	ReferentialLine,
	ReferentialNewResult,
	ReferentialProblem,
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
 * Phase "referential": reads what WSC knows about a workspace, once, or
 * builds a new one in memory (ws init). Read only, never writes.
 *
 * Everything it reads, and every rule of what it reads, is a line of
 * @data BaseReferential; nothing is written here about a file or a key:
 * 1. the model files (file lines workspaceConfigFile, workspaceRulesFile, then
 *    projectConfigFile, projectRulesFile of each project), each with its own
 *    lines in table order: absent (whenAbsent), exists, json (a JSON object
 *    holding only the keys of its prop lines),
 * 2. each prop line of that file: absent (whenAbsent), then its checks in order
 *    (ReferentialChecks, one helper per kind),
 * 3. the schema of the file only turns the checked JSON into its type.
 *
 * The first failing line stops the read (ReferentialFailure: its name, where,
 * why): the following phases need a whole model (the activation phase reads it).
 *
 * The projects: the direct sub-directories of the projects directory (line
 * projectsDir) holding a project marker (line projectConfigDir); the others
 * are listed as unmanaged.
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
	 * @param workspaceRoot - Absolute workspace root (holding the workspace marker).
	 */
	public read(workspaceRoot: string): ReferentialReadResult {
		const { fs, path } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);
		const files: WSCReferentialFile[] = [];
		const dirName = path.basename(root);

		// 1. Workspace scope: .ws/wsc.json, then .ws/rules.json
		const workspace = this._readFile("workspaceConfigFile", root, root, dirName, files);
		if (!workspace.ok) return workspace;
		const workspaceRules = this._readFile("workspaceRulesFile", root, root, dirName, files);
		if (!workspaceRules.ok) return workspaceRules;
		if (workspace.value === undefined) {
			// whenAbsent "missing": _readFile already failed; kept for the type
			return this._failure(root, "workspaceConfigFile", workspace.file, { kind: "absent" });
		}

		// 2. Projects: direct sub-directories of projects/ holding a .pj/
		const markers = ReferentialHelpers.markers();
		const projectsDir = path.join(root, markers.projects);
		const projects: WSCReferentialProject[] = [];
		const unmanaged: string[] = [];

		if (fs.exists(projectsDir)) {
			const kind = ReferentialChecks.exists("dir", fs.isDirectory(projectsDir) ? "directory" : "file");
			if (!kind.ok) return this._failure(root, "projectsDir", projectsDir, kind.problem);

			const names = fs.readDir(projectsDir)
				.filter((name) => fs.isDirectory(path.join(projectsDir, name)))
				.sort();

			for (const name of names) {
				const projectDir = path.join(projectsDir, name);
				if (!fs.exists(path.join(projectDir, markers.project))) {
					unmanaged.push(projectDir);
					continue;
				}

				const project = this._readProject(root, projectDir, name, files);
				if (!project.ok) return project;
				projects.push(project.project);
			}
		}

		return {
			ok: true,
			referential: {
				root,
				files,
				contents: { workspaceConfigFile: workspace.value },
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
	 * A new, empty referential for `root` (ws init): name = the directory
	 * name, no feature, no project, no rule override. Built in memory and
	 * checked with the prop lines of .ws/wsc.json (a directory name that is
	 * not a valid workspace name is refused). Nothing is written here:
	 * writing .ws/wsc.json is an operation of the plan.
	 */
	public newWorkspace(root: string): ReferentialNewResult {
		const { path } = this._ctx.providers;
		const workspaceRoot = path.resolve(root);
		const fileLine = this._line("workspaceConfigFile");
		const config: WSCWorkspaceConfig = {
			version: WSC_WORKSPACE_CONFIG_VERSION,
			name: path.basename(workspaceRoot),
			features: []
		};

		const checked = this._checkProps(fileLine, { ...config }, config.name);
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
					file: this._absolute(workspaceRoot, "workspaceConfigFile"),
					config,
					rules: this._rules(this._absolute(workspaceRoot, "workspaceRulesFile"), undefined)
				},
				projectsDir: path.join(workspaceRoot, ReferentialHelpers.markers().projects),
				projects: [],
				unmanaged: []
			}
		};
	}

	/**
	 * Project scope: .pj/project.json, then .pj/rules.json; the project
	 * directory name is the one its name must equal (equalsDirName).
	 */
	private _readProject(root: string, projectDir: string, dirName: string, files: WSCReferentialFile[]): { ok: true; project: WSCReferentialProject } | ReferentialFailure {
		const config = this._readFile("projectConfigFile", root, projectDir, dirName, files);
		if (!config.ok) return config;
		const rules = this._readFile("projectRulesFile", root, projectDir, dirName, files);
		if (!rules.ok) return rules;
		if (config.value === undefined) {
			// whenAbsent "missing": _readFile already failed; kept for the type
			return this._failure(root, "projectConfigFile", config.file, { kind: "absent" });
		}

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
	 * Reads one model file, by its file line, from `scopeDir` (the workspace
	 * root or a project directory), and records it in `files` (provenance).
	 *
	 * - absent: whenAbsent "missing" → failure; "empty" → value undefined (counts as empty),
	 * - present: the checks of its file line, in order (exists, json), then its prop lines,
	 *   then the schema turns it into its type.
	 */
	private _readFile<Id extends ReferentialFileId>(
		id: Id,
		root: string,
		scopeDir: string,
		dirName: string,
		files: WSCReferentialFile[]
	): { ok: true; file: string; value: ReferentialFileValues[Id] | undefined } | ReferentialFailure {
		const { fs, json, validator } = this._ctx.providers;
		const line = this._line(id);
		const file = this._absolute(scopeDir, id);

		if (!fs.exists(file)) {
			if (line.whenAbsent === "missing") return this._failure(root, id, file, { kind: "absent" });
			files.push({ line: id, file, found: false });
			return { ok: true, file, value: undefined };
		}

		// The file line's own checks, in table order
		let parsed: unknown;
		for (const check of line.check) {
			switch (check.kind) {
				case "exists": {
					const kind = ReferentialChecks.exists("file", fs.isDirectory(file) ? "directory" : "file");
					if (!kind.ok) return this._failure(root, id, file, kind.problem);
					break;
				}
				case "json": {
					const read = json.parse(file);
					if (!read.ok) return this._failure(root, id, file, { kind: "invalidJson" });
					const keys = ReferentialHelpers.propsOf(BaseReferential, line).map((prop) => ReferentialHelpers.parse(prop.path).key);
					const shape = ReferentialChecks.json(read.value, keys);
					if (!shape.ok) return this._failure(root, id, file, shape.problem);
					parsed = read.value;
					break;
				}
				default:
					break;
			}
		}

		// Its prop lines, in table order
		if (!isRecord(parsed)) return this._failure(root, id, file, { kind: "notObject" });
		const props = this._checkProps(line, parsed, dirName);
		if (!props.ok) return this._failure(root, props.rule, file, props.problem, props.key);

		// Its type (cannot fail once every line passed)
		const typed = validator.validate(ReferentialManager._schemas[id], parsed);
		if (!typed.ok) {
			return this._failure(root, id, file, { kind: "tableIncomplete", detail: typed.issues.map((issue) => issue.path).join(", ") });
		}

		files.push({ line: id, file, found: true });
		return { ok: true, file, value: typed.value };
	}

	/**
	 * The prop lines of a file line on a JSON object: absent (whenAbsent),
	 * then each check in order. The first failure: its line, key and problem.
	 */
	private _checkProps(
		fileLine: ReferentialLine,
		value: Readonly<Record<string, unknown>>,
		dirName: string
	): { ok: true } | { ok: false; rule: string; key: string; problem: ReferentialProblem } {
		for (const prop of ReferentialHelpers.propsOf(BaseReferential, fileLine)) {
			const key = ReferentialHelpers.parse(prop.path).key;
			const found = value[key];

			if (found === undefined) {
				if (prop.whenAbsent === "missing") return { ok: false, rule: prop.name, key, problem: { kind: "absent" } };
				continue;
			}

			for (const check of prop.check) {
				const result = ReferentialChecks.prop(check, found, { dirName, file: value });
				if (!result.ok) return { ok: false, rule: prop.name, key, problem: result.problem };
			}
		}
		return { ok: true };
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

	/** A file line of the base table, with its name. */
	private _line(id: ReferentialFileId): ReferentialLine {
		return { name: id, ...BaseReferential.lines[id] };
	}

	/** Absolute path of a file line, from the directory of its scope. */
	private _absolute(scopeDir: string, id: ReferentialFileId): string {
		return this._ctx.providers.path.join(scopeDir, ReferentialHelpers.parse(BaseReferential.lines[id].path).relative);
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
