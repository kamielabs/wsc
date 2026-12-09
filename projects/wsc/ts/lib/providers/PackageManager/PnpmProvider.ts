import type { GitignoreSection } from "@types";
import type {
	PackageManagerContext,
	PackageManagerProvider,
	PackageManagerWorkspaceInit
} from "@providers/PackageManager";

/**
 * pnpm implementation of PackageManagerProvider.
 */
export class PnpmProvider implements PackageManagerProvider {
	public readonly name = "pnpm";

	public readonly gitignore: GitignoreSection = {
		title: "pnpm",
		required: [{
			pattern: "node_modules/",
			severity: "error",
			reason: "installed dependencies must never be pushed to a git remote"
		}],
		recommended: [
			".pnpm-store/",
			"pnpm-debug.log*"
		]
	};

	private constructor(private readonly _ctx: PackageManagerContext) { }

	public static create(ctx: PackageManagerContext) {
		return new PnpmProvider(ctx);
	}

	public static createTest(ctx: PackageManagerContext) {
		return new PnpmProvider(ctx);
	}

	/**
	 * Creates:
	 * - package.json (private workspace root package)
	 * - pnpm-workspace.yaml (projects as workspace packages)
	 */
	public initWorkspace(ctx: PackageManagerWorkspaceInit): string[] {
		const { fs, path } = this._ctx.providers;

		const packageJson = path.join(ctx.root, "package.json");
		const workspaceYaml = path.join(ctx.root, "pnpm-workspace.yaml");

		fs.writeText(packageJson, JSON.stringify({
			name: ctx.name,
			private: true
		}, null, 2) + "\n");

		fs.writeText(workspaceYaml, [
			"packages:",
			`  - "${ctx.projectsPath}/*"`,
			""
		].join("\n"));

		return [packageJson, workspaceYaml];
	}
}
