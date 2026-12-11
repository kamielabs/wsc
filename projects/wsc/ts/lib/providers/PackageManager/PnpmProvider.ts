import { PnpmExclusions } from "@data";
import type { ExclusionSet } from "@types";
import type {
	PackageManagerContext,
	PackageManagerManifestName,
	PackageManagerProjectInit,
	PackageManagerProvider,
	PackageManagerWorkspaceInit
} from "@providers/PackageManager";

/**
 * pnpm implementation of PackageManagerProvider.
 */
export class PnpmProvider implements PackageManagerProvider {
	public readonly name = "pnpm";
	public readonly manifestFile = "package.json";

	public readonly exclusions: ExclusionSet = PnpmExclusions;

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

		const packageJson = path.join(ctx.root, this.manifestFile);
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

	/**
	 * Creates:
	 * - package.json (private package, same name as the WSC project)
	 */
	public initProject(ctx: PackageManagerProjectInit): string[] {
		const { fs, path } = this._ctx.providers;

		const packageJson = path.join(ctx.root, this.manifestFile);

		fs.writeText(packageJson, JSON.stringify({
			name: ctx.name,
			private: true
		}, null, 2) + "\n");

		return [packageJson];
	}

	/**
	 * Reads `name` from <root>/package.json.
	 */
	public manifestName(root: string): PackageManagerManifestName {
		const { json, path } = this._ctx.providers;
		const file = path.join(root, this.manifestFile);

		const parsed = json.parse(file);
		if (!parsed.ok) {
			return { ok: false, file, reason: parsed.reason === "missing" ? "missing" : "invalid" };
		}

		const manifest = parsed.value;
		const name = typeof manifest === "object" && manifest !== null && "name" in manifest ? manifest.name : undefined;
		if (typeof name !== "string" || name === "") {
			return { ok: false, file, reason: "invalid" };
		}

		return { ok: true, file, name };
	}
}
