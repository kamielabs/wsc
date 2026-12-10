import { VersionControlManagerContext } from "@contexts";
import { ManagedFileHeader } from "@data";
import { VersionControlName } from "@providers/VersionControl";
import { ExclusionInspection, ExclusionPattern, ExclusionReport, ExclusionSet } from "@types";

/**
 * Version control orchestration, whatever the version control.
 *
 * WSC is the guarantor of the exclusions it requires, not the owner of the
 * exclusion files: rendering and analysis belong to the provider, this
 * manager only does file I/O and capability checks.
 */
export class VersionControlManager {
	private constructor(
		private readonly _ctx: VersionControlManagerContext
	) { }

	public static create(ctx: VersionControlManagerContext) {
		return new VersionControlManager(ctx);
	}

	public static createTest(ctx: VersionControlManagerContext) {
		return new VersionControlManager(ctx);
	}

	/**
	 * Version control identifier.
	 */
	public get name(): VersionControlName {
		return this._ctx.providers.versionControl.name;
	}

	/**
	 * Whether the version control can exclude files.
	 */
	public supportsExclusions(): boolean {
		return this._ctx.providers.versionControl.ignore !== undefined;
	}

	/**
	 * Writes a new exclusion file in a directory. Overwrites: callers create only.
	 *
	 * @returns the written file, undefined when exclusions are unsupported.
	 */
	public writeExclusions(dir: string, sets: readonly ExclusionSet[]): string | undefined {
		const { fs, path, versionControl } = this._ctx.providers;
		const ignore = versionControl.ignore;
		if (ignore === undefined) return undefined;

		const file = path.join(dir, ignore.fileName);
		fs.writeText(file, ignore.render(sets, ManagedFileHeader));
		return file;
	}

	/**
	 * Checks that every required exclusion of the sets is applied in a directory.
	 * A missing file is reported with every exclusion missing.
	 *
	 * @returns the report, undefined when exclusions are unsupported.
	 */
	public checkExclusions(dir: string, sets: readonly ExclusionSet[]): ExclusionReport | undefined {
		const { fs, path, versionControl } = this._ctx.providers;
		const ignore = versionControl.ignore;
		if (ignore === undefined) return undefined;

		const file = path.join(dir, ignore.fileName);
		const exists = fs.exists(file);
		const content = exists ? fs.readText(file) : "";

		return {
			file,
			exists,
			issues: ignore.check(content, sets.flatMap((set) => set.required))
		};
	}

	/**
	 * Inspects the exclusion file of a directory against patterns.
	 * A missing file is inspected as empty.
	 *
	 * @returns the inspection, undefined when exclusions are unsupported.
	 */
	public inspectExclusions(dir: string, patterns: readonly ExclusionPattern[]): { file: string; exists: boolean; inspection: ExclusionInspection } | undefined {
		const { fs, path, versionControl } = this._ctx.providers;
		const ignore = versionControl.ignore;
		if (ignore === undefined) return undefined;

		const file = path.join(dir, ignore.fileName);
		const exists = fs.exists(file);
		const content = exists ? fs.readText(file) : "";

		return { file, exists, inspection: ignore.inspect(content, patterns) };
	}
}
