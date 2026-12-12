import { parseDocument } from "yaml";

import { PackageManagerVersionPattern, PnpmExclusions, PnpmFiles } from "@data";
import type { ExclusionSet } from "@types";
import { isRecord } from "@helpers";
import type {
	PackageManagerContext,
	PackageManagerDependencyBuilds,
	PackageManagerDependencyBuildsSetting,
	PackageManagerDevDependencies,
	PackageManagerManifestField,
	PackageManagerManifestUpdate,
	PackageManagerManifestName,
	PackageManagerPin,
	PackageManagerProjectInit,
	PackageManagerProvider,
	PackageManagerRunScript,
	PackageManagerRunScriptResult,
	PackageManagerScripts,
	PackageManagerVersion,
	PackageManagerWorkspaceInit
} from "@providers/PackageManager";

/**
 * pnpm implementation of PackageManagerProvider.
 */
export class PnpmProvider implements PackageManagerProvider {
	public readonly name = "pnpm";
	public readonly manifestFile = "package.json";
	public readonly dependencyBuildsSetting: PackageManagerDependencyBuildsSetting = {
		file: PnpmFiles.workspaceFile,
		key: PnpmFiles.buildsKey
	};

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
	 * - package.json (private workspace root package, pinned to the given
	 *   pnpm version through `packageManager`)
	 * - pnpm-workspace.yaml (projects as workspace packages)
	 */
	public initWorkspace(ctx: PackageManagerWorkspaceInit): string[] {
		const { fs, path } = this._ctx.providers;

		const packageJson = path.join(ctx.root, this.manifestFile);
		const workspaceYaml = path.join(ctx.root, PnpmFiles.workspaceFile);

		fs.writeText(packageJson, JSON.stringify({
			name: ctx.name,
			private: true,
			packageManager: this.pinFor(ctx.version)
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
			...ctx.fields,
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
	 * Reads `field` from <root>/package.json.
	 */
	public manifestField(root: string, field: string): PackageManagerManifestField {
		const { json, path } = this._ctx.providers;
		const file = path.join(root, this.manifestFile);

		const parsed = json.parse(file);
		if (!parsed.ok) {
			return { ok: false, file, reason: parsed.reason === "missing" ? "missing" : "invalid" };
		}

		const manifest = parsed.value;
		return isRecord(manifest) ? { ok: true, file, value: manifest[field] } : { ok: false, file, reason: "invalid" };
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
	 * `pnpm --version` from `cwd`.
	 */
	public async version(cwd: string): Promise<PackageManagerVersion> {
		const args = ["--version"];
		const command = ["pnpm", ...args].join(" ");

		const result = await this._ctx.providers.process.read({ command: "pnpm", args, cwd });
		if (!result.ok) {
			switch (result.reason) {
				case "spawn": return { ok: false, command, detail: result.detail };
				case "exit": return { ok: false, command, detail: `exit code ${result.code}` };
				case "signal": return { ok: false, command, detail: `stopped by ${result.signal}` };
			}
		}

		const version = result.stdout.trim();
		return PackageManagerVersionPattern.test(version)
			? { ok: true, version }
			: { ok: false, command, detail: `unexpected output "${version}"` };
	}

	/**
	 * Reads `packageManager` from <root>/package.json.
	 */
	public pin(root: string): PackageManagerPin {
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

		const pin = manifest["packageManager"];
		if (pin === undefined) return { ok: true, file, pin: undefined };
		return typeof pin === "string" ? { ok: true, file, pin } : { ok: false, file, reason: "invalid" };
	}

	public pinFor(version: string): string {
		return `${this.name}@${version}`;
	}

	/**
	 * Reads `allowBuilds` from <root>/pnpm-workspace.yaml (absent = none).
	 */
	public dependencyBuilds(root: string): PackageManagerDependencyBuilds {
		const read = this._workspaceDocument(root);
		if (!read.ok) return read;

		const content: unknown = read.document.toJS();
		if (content !== null && !isRecord(content)) return { ok: false, file: read.file, reason: "invalid" };

		const record = content === null ? undefined : content[PnpmFiles.buildsKey];
		if (record === undefined || record === null) return { ok: true, file: read.file, builds: {} };
		if (!isRecord(record)) return { ok: false, file: read.file, reason: "invalid" };

		const decisions: Record<string, boolean> = {};
		for (const [name, allowed] of Object.entries(record)) {
			if (typeof allowed !== "boolean") return { ok: false, file: read.file, reason: "invalid" };
			decisions[name] = allowed;
		}

		return { ok: true, file: read.file, builds: decisions };
	}

	/**
	 * Adds the missing names to `allowBuilds` of <root>/pnpm-workspace.yaml,
	 * keeping the rest of the file (comments included).
	 */
	public addDependencyBuilds(root: string, builds: Record<string, boolean>): PackageManagerManifestUpdate {
		const declared = this.dependencyBuilds(root);
		if (!declared.ok) return declared;

		const read = this._workspaceDocument(root);
		if (!read.ok) return read;

		for (const [name, allowed] of Object.entries(builds)) {
			if (declared.builds[name] === undefined) read.document.setIn([PnpmFiles.buildsKey, name], allowed);
		}

		this._ctx.providers.fs.writeText(read.file, read.document.toString());
		return { ok: true, file: read.file };
	}

	public scriptSequence(scripts: readonly string[]): string {
		return scripts.map((script) => `${this.name} run ${script}`).join(" && ");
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
	 * Parses <root>/pnpm-workspace.yaml as a YAML document (comments kept).
	 */
	private _workspaceDocument(root: string):
		| { ok: true; file: string; document: ReturnType<typeof parseDocument> }
		| { ok: false; file: string; reason: "missing" | "invalid" } {
		const { fs, path } = this._ctx.providers;
		const file = path.join(root, PnpmFiles.workspaceFile);

		if (!fs.exists(file)) return { ok: false, file, reason: "missing" };

		const document = parseDocument(fs.readText(file));
		if (document.errors.length > 0) return { ok: false, file, reason: "invalid" };

		return { ok: true, file, document };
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
