import { PnpmExclusions } from "@data";
import type { ExclusionSet } from "@types";
import { isRecord } from "@helpers";
import type {
	PackageManagerContext,
	PackageManagerDevDependencies,
	PackageManagerManifestUpdate,
	PackageManagerManifestName,
	PackageManagerProjectInit,
	PackageManagerProvider,
	PackageManagerRunScript,
	PackageManagerRunScriptResult,
	PackageManagerScripts,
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
	 * - package.json (private package, same name as the WSC project,
	 *   toolchain scripts when the language has some)
	 */
	public initProject(ctx: PackageManagerProjectInit): string[] {
		const { fs, path } = this._ctx.providers;

		const packageJson = path.join(ctx.root, this.manifestFile);
		const scripts = Object.keys(ctx.scripts).length === 0 ? {} : { scripts: ctx.scripts };

		fs.writeText(packageJson, JSON.stringify({
			name: ctx.name,
			private: true,
			...scripts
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

	/**
	 * Reads `scripts` from <root>/package.json.
	 */
	public scripts(root: string): PackageManagerScripts {
		const read = this._stringRecord(root, "scripts");
		return read.ok ? { ok: true, file: read.file, scripts: read.record } : read;
	}

	/**
	 * Reads `devDependencies` from <root>/package.json.
	 */
	public devDependencies(root: string): PackageManagerDevDependencies {
		const read = this._stringRecord(root, "devDependencies");
		return read.ok ? { ok: true, file: read.file, devDependencies: read.record } : read;
	}

	/**
	 * Adds the missing names to `devDependencies` of <root>/package.json,
	 * keeping every other key and the file indentation (tab or spaces).
	 */
	public addDevDependencies(root: string, devDependencies: Record<string, string>): PackageManagerManifestUpdate {
		const { fs, json, path } = this._ctx.providers;
		const file = path.join(root, this.manifestFile);

		const parsed = json.parse(file);
		if (!parsed.ok) {
			return { ok: false, file, reason: parsed.reason === "missing" ? "missing" : "invalid" };
		}

		const manifest = parsed.value;
		const declared = this._stringRecord(root, "devDependencies");
		if (!isRecord(manifest) || !declared.ok) {
			return { ok: false, file, reason: "invalid" };
		}

		const merged = { ...devDependencies, ...declared.record };
		const sorted = Object.fromEntries(Object.entries(merged).sort(([a], [b]) => a.localeCompare(b)));
		const indent = /^\t/m.test(fs.readText(file)) ? "\t" : 2;

		fs.writeText(file, JSON.stringify({ ...manifest, devDependencies: sorted }, null, indent) + "\n");
		return { ok: true, file };
	}

	/**
	 * `pnpm run <script>` from the package directory.
	 */
	public async runScript(request: PackageManagerRunScript): Promise<PackageManagerRunScriptResult> {
		const args = ["run", request.script];
		const command = ["pnpm", ...args].join(" ");

		const result = await this._ctx.providers.process.run({ command: "pnpm", args, cwd: request.root });
		return { ...result, command };
	}

	/**
	 * Reads a record of strings (`scripts`, `devDependencies`) from
	 * <root>/package.json. An absent key is an empty record.
	 */
	private _stringRecord(root: string, key: string):
		| { ok: true; file: string; record: Record<string, string> }
		| { ok: false; file: string; reason: "missing" | "invalid" } {
		const { json, path } = this._ctx.providers;
		const file = path.join(root, this.manifestFile);

		const parsed = json.parse(file);
		if (!parsed.ok) {
			return { ok: false, file, reason: parsed.reason === "missing" ? "missing" : "invalid" };
		}

		const manifest = parsed.value;
		if (!isRecord(manifest)) {
			return { ok: false, file, reason: "invalid" };
		}

		const declared = manifest[key];
		if (declared === undefined) {
			return { ok: true, file, record: {} };
		}
		if (!isRecord(declared)) {
			return { ok: false, file, reason: "invalid" };
		}

		const record: Record<string, string> = {};
		for (const [name, value] of Object.entries(declared)) {
			if (typeof value !== "string") return { ok: false, file, reason: "invalid" };
			record[name] = value;
		}

		return { ok: true, file, record };
	}
}
