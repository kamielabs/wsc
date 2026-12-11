import { ToolchainManagerContext } from "@contexts";
import { LanguageReferentialsData } from "@data";
import type { PackageManagerRunScriptResult } from "@providers/PackageManager";
import type { ProjectType, TCPlan, TCProject, ToolchainCapability } from "@types";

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
	 * Package scripts a new project of `type` declares: one per capability
	 * filled by a tool (required or optional), named after the capability.
	 */
	public scripts(type: ProjectType): Record<string, string> {
		const { tools } = this._ctx.providers;
		const referential = LanguageReferentialsData[type];
		const scripts: Record<string, string> = {};

		for (const [capability, entry] of Object.entries(referential)) {
			if (entry.requirement === "n/a") continue;
			scripts[capability] = tools[entry.tool].scriptCommand(type);
		}

		return scripts;
	}

	/**
	 * What `capability` will do on `projects`. Read only.
	 *
	 * Per project, from its language referential and its package scripts:
	 * - not applicable: skipped;
	 * - script present: run;
	 * - script absent: skipped when optional, an issue when required;
	 * - unreadable package manifest: an issue.
	 *
	 * @param workspaceRoot - Absolute workspace root (projects paths are relative to it).
	 */
	public plan(capability: ToolchainCapability, workspaceRoot: string, projects: TCProject[]): TCPlan {
		const { packageManager, path } = this._ctx.providers;
		const plan: TCPlan = { capability, run: [], skipped: [], issues: [] };

		for (const project of projects) {
			const { type } = project.config;
			const entry = LanguageReferentialsData[type][capability];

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
				tool: entry.tool,
				file: packageManager.manifestFile
			});
		}

		return plan;
	}

	/**
	 * Runs the script of `capability` of one project through the package
	 * manager. A workspace run is the caller's loop over the planned
	 * projects, one at a time, stopping at the first failure.
	 */
	public run(capability: ToolchainCapability, workspaceRoot: string, project: TCProject): Promise<PackageManagerRunScriptResult> {
		const { packageManager, path } = this._ctx.providers;

		return packageManager.runScript({ root: path.resolve(workspaceRoot, project.path), script: capability });
	}
}
