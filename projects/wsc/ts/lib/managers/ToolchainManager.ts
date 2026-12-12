import { ToolchainManagerContext } from "@contexts";
import { LanguageCompositesData, LanguageManifests, LanguageReferentialsData, LanguageSkeletons, ToolchainComposites, ToolchainRunnables } from "@data";
import type { PackageManagerRunScriptResult } from "@providers/PackageManager";
import type { CapabilityRequirement, ExclusionSet, ProjectType, TCCheckResult, TCFile, TCPlan, TCProject, TCSetupPlan, ToolchainComposite, ToolchainRunnable, ToolLayout, ToolName, ToolSetup, WSCWorkspaceConfig } from "@types";

/**
 * Orchestrates the toolchain capabilities (`wsc lint`, ...).
 *
 * WSC never starts a tool: each capability is a package script named after
 * it (`lint`), declared from the language referential of the project and
 * run by the package manager. A workspace without WSC keeps the exact
 * same command (`pnpm run lint` in each project).
 *
 * Child of the workspace at business level: every method takes the
 * workspace root and the projects already listed and checked by
 * ProjectsManager.
 */
export class ToolchainManager {
	private constructor(
		private readonly _ctx: ToolchainManagerContext
	) { }

	public static create(ctx: ToolchainManagerContext): ToolchainManager {
		return new ToolchainManager(ctx);
	}

	public static createTest(ctx: ToolchainManagerContext): ToolchainManager {
		return new ToolchainManager(ctx);
	}

	/**
	 * Package scripts a new project of `type` declares, named after what
	 * they run: one per script capability filled by a tool, then one per
	 * composite verb chaining them (required or optional).
	 */
	public scripts(type: ProjectType): Record<string, string> {
		const scripts: Record<string, string> = {};

		for (const runnable of ToolchainRunnables) {
			const entry = this._runnable(type, runnable);
			if (entry.requirement !== "n/a" && entry.command !== undefined) scripts[runnable] = entry.command;
		}

		return scripts;
	}

	/**
	 * Version control exclusions the tools of `types` need at the workspace
	 * root (one set per tool, each tool once). Read by the
	 * VersionControlManager, the single place computing the exclusions.
	 */
	public exclusions(types: readonly ProjectType[]): ExclusionSet[] {
		const { tools } = this._ctx.providers;
		const seen = new Set<ToolName>();
		const sets: ExclusionSet[] = [];

		for (const type of types) {
			for (const entry of Object.values(LanguageReferentialsData[type])) {
				if (entry.requirement === "n/a" || seen.has(entry.tool)) continue;
				seen.add(entry.tool);
				const set = tools[entry.tool].exclusions(type);
				if (set !== undefined) sets.push(set);
			}
		}

		return sets;
	}

	/**
	 * Package manifest fields a project of `type` must declare (ts: `type: "module"`).
	 */
	public manifestFields(type: ProjectType): Record<string, string> {
		return { ...LanguageManifests[type] };
	}

	/**
	 * Files a new project of `type` starts with, relative to the project:
	 * the configuration files of its tools (tsconfig.json, ...) and the
	 * starting sources of its language (ts/index.ts, ...).
	 * Written by `projects init` in the new (empty) project.
	 */
	public projectFiles(workspaceRoot: string, config: WSCWorkspaceConfig, type: ProjectType): TCFile[] {
		const files: TCFile[] = this._tools(type, this._layout(workspaceRoot, config)).flatMap(({ setup }) => setup.projectFiles);

		for (const file of LanguageSkeletons[type]) {
			if (!files.some((planned) => planned.path === file.path)) files.push({ path: file.path, content: file.content });
		}

		return files;
	}

	/**
	 * What the workspace root misses for the tools of `type`. Read only.
	 * Only missing files and missing dev dependency names are planned:
	 * what exists (even edited by hand) is never rewritten.
	 */
	public setupPlan(workspaceRoot: string, config: WSCWorkspaceConfig, type: ProjectType): TCSetupPlan {
		const { fs, packageManager, path } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);

		const declared = packageManager.devDependencies(root);
		if (!declared.ok) {
			return { ok: false, file: declared.file };
		}

		const decided = packageManager.dependencyBuilds(root);
		if (!decided.ok) {
			return { ok: false, file: decided.file };
		}

		const files: TCFile[] = [];
		const devDependencies: Record<string, string> = {};
		const dependencyBuilds: Record<string, boolean> = {};

		for (const { setup } of this._tools(type, this._layout(root, config))) {
			for (const file of setup.files) {
				if (!fs.exists(path.join(root, file.path)) && !files.some((planned) => planned.path === file.path)) {
					files.push(file);
				}
			}
			for (const [name, range] of Object.entries(setup.devDependencies)) {
				if (declared.devDependencies[name] === undefined) devDependencies[name] = range;
			}
			for (const [name, allowed] of Object.entries(setup.dependencyBuilds)) {
				if (decided.builds[name] === undefined) dependencyBuilds[name] = allowed;
			}
		}

		return { ok: true, type, files, devDependencies, dependencyBuilds, buildsSetting: packageManager.dependencyBuildsSetting };
	}

	/**
	 * Applies a setup plan at the workspace root: writes the missing files,
	 * declares the missing dev dependencies. Returns the written paths.
	 * Nothing is installed (the package manager install stays the user's).
	 */
	public setup(workspaceRoot: string, plan: TCSetupPlan & { ok: true }): { ok: true; written: string[] } | { ok: false; file: string } {
		const { fs, packageManager, path } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);
		const written: string[] = [];

		if (Object.keys(plan.devDependencies).length > 0) {
			const updated = packageManager.addDevDependencies(root, plan.devDependencies);
			if (!updated.ok) return { ok: false, file: updated.file };
			written.push(updated.file);
		}

		if (Object.keys(plan.dependencyBuilds).length > 0) {
			const updated = packageManager.addDependencyBuilds(root, plan.dependencyBuilds);
			if (!updated.ok) return { ok: false, file: updated.file };
			written.push(updated.file);
		}

		for (const file of plan.files) {
			const target = path.join(root, file.path);
			fs.writeText(target, file.content);
			written.push(target);
		}

		return { ok: true, written };
	}

	/**
	 * Toolchain check of a workspace. Read only.
	 * - errors: for each project type in use, a missing configuration file or
	 *   dev dependency at the root; per project, a missing configuration file,
	 *   a missing required script or an unreadable package manifest;
	 * - warnings: a script differing from what the referential declares
	 *   (it may be customised on purpose).
	 */
	public check(workspaceRoot: string, config: WSCWorkspaceConfig, projects: TCProject[]): TCCheckResult {
		const { fs, packageManager, path } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);
		const layout = this._layout(root, config);
		const result: TCCheckResult = { errors: [], warnings: [] };

		const types = [...new Set(projects.map((project) => project.config.type))];
		for (const type of types) {
			const plan = this.setupPlan(root, config, type);
			if (!plan.ok) {
				result.errors.push({ kind: "manifestUnreadable", path: ".", file: path.basename(plan.file) });
				continue;
			}
			for (const { tool, setup } of this._tools(type, layout)) {
				for (const file of setup.files) {
					if (plan.files.some((missing) => missing.path === file.path)) {
						result.errors.push({ kind: "configMissing", type, tool, file: file.path });
					}
				}
				for (const name of Object.keys(setup.devDependencies)) {
					if (plan.devDependencies[name] !== undefined) {
						result.errors.push({ kind: "devDependencyMissing", type, tool, name, file: packageManager.manifestFile });
					}
				}
				for (const name of Object.keys(setup.dependencyBuilds)) {
					if (plan.dependencyBuilds[name] !== undefined) {
						result.errors.push({ kind: "dependencyBuildMissing", type, tool, name, ...plan.buildsSetting });
					}
				}
			}
		}

		for (const project of projects) {
			const { type } = project.config;
			const projectRoot = path.resolve(root, project.path);

			for (const { tool, setup } of this._tools(type, layout)) {
				for (const file of setup.projectFiles) {
					if (!fs.exists(path.join(projectRoot, file.path))) {
						result.errors.push({ kind: "projectConfigMissing", path: project.path, type, tool, file: file.path });
					}
				}
			}

			const declared = packageManager.scripts(projectRoot);
			if (!declared.ok) {
				result.errors.push({ kind: "manifestUnreadable", path: project.path, file: packageManager.manifestFile });
				continue;
			}

			for (const [field, expected] of Object.entries(this.manifestFields(type))) {
				const read = packageManager.manifestField(projectRoot, field);
				const found = read.ok ? read.value : undefined;
				if (found !== expected) {
					result.errors.push({
						kind: "manifestFieldMismatch",
						path: project.path,
						type,
						file: packageManager.manifestFile,
						field,
						expected,
						found: found === undefined ? "(absent)" : JSON.stringify(found)
					});
				}
			}

			for (const script of ToolchainRunnables) {
				const entry = this._runnable(type, script);
				if (entry.requirement === "n/a" || entry.command === undefined) continue;

				const expected = entry.command;
				const found = declared.scripts[script];

				if (found === undefined) {
					if (entry.requirement === "required") {
						result.errors.push({ kind: "scriptMissing", path: project.path, type, script, by: entry.by, file: packageManager.manifestFile });
					}
					continue;
				}

				if (found !== expected) {
					result.warnings.push({ kind: "scriptModified", path: project.path, script, expected, found });
				}
			}
		}

		return result;
	}

	/**
	 * What `capability` (a script capability or a composite) will do on
	 * `projects`. Read only.
	 *
	 * Per project, from its language referential and its package scripts:
	 * - not applicable: skipped;
	 * - script present: run;
	 * - script absent: skipped when optional, an issue when required;
	 * - unreadable package manifest: an issue.
	 *
	 * @param workspaceRoot - Absolute workspace root (projects paths are relative to it).
	 */
	public plan(capability: ToolchainRunnable, workspaceRoot: string, projects: TCProject[]): TCPlan {
		const { packageManager, path } = this._ctx.providers;
		const plan: TCPlan = { capability, run: [], skipped: [], issues: [] };

		for (const project of projects) {
			const { type } = project.config;
			const entry = this._runnable(type, capability);

			if (entry.requirement === "n/a") {
				plan.skipped.push({ reason: "notApplicable", path: project.path, type, script: capability });
				continue;
			}

			const declared = packageManager.scripts(path.resolve(workspaceRoot, project.path));
			if (!declared.ok) {
				plan.issues.push({ kind: "manifestUnreadable", path: project.path, file: packageManager.manifestFile });
				continue;
			}

			if (declared.scripts[capability] !== undefined) {
				plan.run.push(project);
				continue;
			}

			if (entry.requirement === "optional") {
				plan.skipped.push({ reason: "optionalMissing", path: project.path, type, script: capability });
				continue;
			}

			plan.issues.push({
				kind: "scriptMissing",
				path: project.path,
				type,
				script: capability,
				by: entry.by,
				file: packageManager.manifestFile
			});
		}

		return plan;
	}

	/**
	 * Tools of the referential of `type` (required or optional) and their setup.
	 */
	private _tools(type: ProjectType, layout: ToolLayout): { tool: ToolName; setup: ToolSetup }[] {
		const { tools } = this._ctx.providers;

		return Object.values(LanguageReferentialsData[type]).flatMap((entry) => entry.requirement === "n/a"
			? []
			: [{ tool: entry.tool, setup: tools[entry.tool].setup(type, layout) }]);
	}

	/**
	 * What runs `runnable` for `type`: its requirement, the command of its
	 * package script (undefined: the tool runs through no script) and what
	 * fills it (the tool, or the steps of a composite), for messages.
	 */
	private _runnable(type: ProjectType, runnable: ToolchainRunnable):
		| { requirement: "n/a" }
		| { requirement: CapabilityRequirement; command: string | undefined; by: string } {
		if (this._isComposite(runnable)) {
			const entry = LanguageCompositesData[type][runnable];
			if (entry.requirement === "n/a") return entry;
			return {
				requirement: entry.requirement,
				command: this._ctx.providers.packageManager.scriptSequence(entry.steps),
				by: entry.steps.join(" → ")
			};
		}

		const entry = LanguageReferentialsData[type][runnable];
		if (entry.requirement === "n/a") return entry;
		return {
			requirement: entry.requirement,
			command: this._ctx.providers.tools[entry.tool].scriptCommand(type),
			by: entry.tool
		};
	}

	private _isComposite(runnable: ToolchainRunnable): runnable is ToolchainComposite {
		return ToolchainComposites.some((composite) => composite === runnable);
	}

	/**
	 * Layout of the workspace for the tools. Projects are direct children of
	 * the projects directory: the way back to the root is the same for all.
	 */
	private _layout(workspaceRoot: string, config: WSCWorkspaceConfig): ToolLayout {
		const { path } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);
		const project = path.resolve(root, config.paths.projects, "project");

		return {
			projectsPath: config.paths.projects,
			rootFromProject: path.toPortable(path.relative(project, root))
		};
	}

	/**
	 * Runs the script of `capability` of one project through the package
	 * manager. A workspace run is the caller's loop over the planned
	 * projects, one at a time, stopping at the first failure.
	 */
	public run(capability: ToolchainRunnable, workspaceRoot: string, project: TCProject): Promise<PackageManagerRunScriptResult> {
		const { packageManager, path } = this._ctx.providers;

		return packageManager.runScript({ root: path.resolve(workspaceRoot, project.path), script: capability });
	}
}
