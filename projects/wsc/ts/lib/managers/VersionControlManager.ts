import { VersionControlManagerContext } from "@contexts";
import {
	CommonExclusions,
	CustomExclusionsTitle,
	ExclusionBlock,
	ExclusionNamePattern,
	ExclusionOverrideSeverities,
	ExclusionSeverities,
	WorkspaceConfigFile,
	WorkspaceExclusions,
	WorkspaceMarker,
	WorkspaceStateExclusions
} from "@data";
import { ProjectTypes } from "@data";
import { VersionControlName } from "@providers/VersionControl";
import { WorkspaceConfigSchema } from "@schemas";
import {
	ExclusionCustom,
	ExclusionInspection,
	ExclusionListEntry,
	ExclusionOverride,
	ExclusionOverrideSeverity,
	ExclusionPattern,
	ExclusionReport,
	ExclusionSet,
	ExclusionSyncReport,
	ProjectType,
	VCSExclusionChange,
	VCSExclusionChangeResult,
	VCSExclusionsCheckResult,
	VCSExclusionsInitResult,
	VCSExclusionsListResult,
	VCSExclusionsSyncResult,
	WorkspaceExclusionsConfig,
	WSCWorkspaceConfig
} from "@types";

/**
 * Version control of a workspace (`wsc vcs`), whatever the version control.
 *
 * Child of the workspace at business level: every method works on a
 * workspace root and its configuration, loaded and validated by the
 * WorkspacesManager first. Exclusions are stored in `.ws/wsc.json`
 * (`exclusions` section), the workspace file.
 *
 * WSC is the guarantor of the exclusions it requires, not the owner of the
 * exclusion files: rendering and analysis belong to the provider, this
 * manager computes the effective exclusions and does the file I/O.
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
	 * Writes the exclusion files of a new workspace: `.ws/` (WSC internal
	 * state) then the root (builtin exclusions). Overwrites: callers create only.
	 */
	public initExclusions(workspaceRoot: string): VCSExclusionsInitResult {
		const { path } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);

		const written = [
			this._writeExclusions(path.join(root, WorkspaceMarker), [WorkspaceStateExclusions]),
			// A new workspace: no project yet, no override, no custom exclusion.
			this._writeExclusions(root, this._builtinSets([]))
		];

		const created = written.filter((file) => file !== undefined);
		if (created.length !== written.length) {
			return { ok: false, event: "versionControlExclusionsUnsupported", value: this.name };
		}

		return { ok: true, created };
	}

	/**
	 * Checks that every required exclusion is applied. Read only.
	 * - <root>: WSC + package manager + tools (of the project types in use) required exclusions, with the
	 *   workspace overrides and custom exclusions applied
	 * - <root>/.ws: WSC internal state (not overridable)
	 */
	public checkExclusions(workspaceRoot: string, config: WSCWorkspaceConfig): VCSExclusionsCheckResult {
		const { path } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);

		const reports = [
			this._checkExclusions(root, this._rootExclusions(root, config)),
			this._checkExclusions(path.join(root, WorkspaceMarker), [WorkspaceStateExclusions])
		];

		const exclusions = reports.filter((report) => report !== undefined);
		if (exclusions.length !== reports.length) {
			return { ok: false, event: "versionControlExclusionsUnsupported", value: this.name };
		}

		return { ok: true, reports: exclusions };
	}

	/**
	 * Lists everything about the exclusion files of the workspace. Read only.
	 *
	 * For each file (root, then `.ws/`):
	 * - managed: required exclusions with their effective severity, source and
	 *   state ("off" ones are listed, not checked);
	 * - recommended: exclusions WSC writes in its blocks, informative state;
	 * - unmanaged: every other meaningful line of the file, as written.
	 */
	public listExclusions(workspaceRoot: string, config: WSCWorkspaceConfig): VCSExclusionsListResult {
		const { path } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);
		const overrides = this._overrides(config.exclusions);

		const groups: { dir: string; sets: ExclusionSet[]; overridable: boolean }[] = [
			{ dir: root, sets: [...this._builtinRootExclusions(root, config), this._customExclusions(config.exclusions)], overridable: true },
			{ dir: path.join(root, WorkspaceMarker), sets: [WorkspaceStateExclusions], overridable: false }
		];

		const entries: ExclusionListEntry[] = [];

		for (const group of groups) {
			const managed = group.sets.flatMap((set) => set.required.map((rule) => ({ set, rule })));
			const recommended = group.sets.flatMap((set) => set.recommended.map((pattern) => ({ set, pattern })));

			const inspected = this._inspectExclusions(group.dir, [
				...managed.map((item) => item.rule),
				...recommended.map((item) => item.pattern)
			]);
			if (inspected === undefined) {
				return { ok: false, event: "versionControlExclusionsUnsupported", value: this.name };
			}

			const file = path.relative(root, inspected.file);
			const coverage = inspected.inspection.coverage;

			managed.forEach(({ set, rule }, index) => {
				const override = group.overridable ? overrides.get(rule.name) : undefined;
				const covered = coverage[index] ?? { state: "missing" };
				entries.push({
					file,
					category: "managed",
					name: rule.name,
					directory: rule.directory,
					severity: override ?? rule.severity,
					source: set.title === CustomExclusionsTitle ? "custom" : override === undefined ? "builtin" : "override",
					origin: set.title,
					status: override === "off" ? "off" : covered.state,
					line: covered.state === "missing" ? undefined : covered.line
				});
			});

			recommended.forEach(({ set, pattern }, index) => {
				const covered = coverage[managed.length + index] ?? { state: "missing" };
				entries.push({
					file,
					category: "recommended",
					name: pattern.name,
					directory: pattern.directory,
					severity: undefined,
					source: undefined,
					origin: set.title,
					status: covered.state,
					line: covered.state === "missing" ? undefined : covered.line
				});
			});

			for (const line of inspected.inspection.lines) {
				if (line.known) continue;
				entries.push({
					file,
					category: "unmanaged",
					name: line.text,
					directory: false,
					severity: undefined,
					source: undefined,
					origin: undefined,
					status: undefined,
					line: line.line
				});
			}
		}

		return { ok: true, root, entries };
	}

	/**
	 * Rewrites the WSC block of every exclusion file of the workspace from the
	 * effective exclusions (builtins, overrides, custom; "off" ones are left
	 * out). Lines outside the blocks are never touched.
	 *
	 * Every file is analysed before any write: invalid markers in one file
	 * stop the whole synchronization. `dryRun` reports without writing.
	 *
	 * @param upcomingTypes - Project types about to be in use (a project being
	 *   created), counted with the ones already in the workspace.
	 */
	public syncExclusions(workspaceRoot: string, config: WSCWorkspaceConfig, dryRun: boolean, upcomingTypes: readonly ProjectType[] = []): VCSExclusionsSyncResult {
		const { path } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);

		const groups: { dir: string; sets: ExclusionSet[] }[] = [
			{ dir: root, sets: this._rootExclusions(root, config, upcomingTypes) },
			{ dir: path.join(root, WorkspaceMarker), sets: [WorkspaceStateExclusions] }
		];

		// Dry run first: nothing is written unless every file can be synchronized.
		for (const group of groups) {
			const report = this._syncExclusions(group.dir, group.sets, true);
			if (report === undefined) {
				return { ok: false, event: "versionControlExclusionsUnsupported", value: this.name };
			}
			if (!report.ok) {
				return { ok: false, event: "exclusionsSyncInvalidMarkers", value: `${report.file}:${report.line}` };
			}
		}

		const reports: Extract<VCSExclusionsSyncResult, { ok: true }>["reports"] = [];
		for (const group of groups) {
			const report = this._syncExclusions(group.dir, group.sets, dryRun);
			if (report === undefined) {
				return { ok: false, event: "versionControlExclusionsUnsupported", value: this.name };
			}
			if (!report.ok) {
				return { ok: false, event: "exclusionsSyncInvalidMarkers", value: `${report.file}:${report.line}` };
			}
			reports.push(report);
		}

		return { ok: true, root, reports };
	}

	/**
	 * Changes the workspace exclusions in `.ws/wsc.json`.
	 *
	 * The new configuration is fully validated before being written:
	 * nothing is written on failure, nor when `dryRun` (validation only). Empty lists, and an empty exclusions
	 * section, are removed. The exclusion file itself is not touched.
	 */
	public changeExclusions(workspaceRoot: string, config: WSCWorkspaceConfig, change: VCSExclusionChange, dryRun: boolean): VCSExclusionChangeResult {
		const { json, path, validator } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);
		const file = path.join(root, WorkspaceMarker, WorkspaceConfigFile);
		const { name } = change;
		const value = change.kind === "remove" ? "" : change.severity;
		const fail = (event: Extract<VCSExclusionChangeResult, { ok: false }>["event"]): VCSExclusionChangeResult =>
			({ ok: false, event, name, value, file });

		const builtin = this._builtinRootExclusions(root, config).flatMap((set) => set.required).find((rule) => rule.name === name);
		const overrides: ExclusionOverride[] = [...(config.exclusions?.overrides ?? [])];
		const custom: ExclusionCustom[] = [...(config.exclusions?.custom ?? [])];
		const overrideIndex = overrides.findIndex((override) => override.name === name);
		const customIndex = custom.findIndex((rule) => rule.name === name);

		let done: Extract<VCSExclusionChangeResult, { ok: true }>["event"];
		let severity = value;

		switch (change.kind) {
			case "set": {
				if (builtin !== undefined) {
					const next = ExclusionOverrideSeverities.find((candidate) => candidate === change.severity);
					if (next === undefined) return fail("exclusionInvalidSeverity");
					if (overrideIndex >= 0) overrides.splice(overrideIndex, 1);
					if (next === builtin.severity) {
						done = "exclusionResetDone";
					} else {
						overrides.push({ name, severity: next });
						done = "exclusionSetDone";
					}
					break;
				}
				const current = custom[customIndex];
				if (current === undefined) return fail("exclusionNotFound");
				if (change.severity === "off") return fail("exclusionCustomOff");
				const next = ExclusionSeverities.find((candidate) => candidate === change.severity);
				if (next === undefined) return fail("exclusionInvalidSeverity");
				custom[customIndex] = { ...current, severity: next };
				done = "exclusionSetDone";
				break;
			}
			case "add": {
				if (builtin !== undefined) return fail("exclusionIsBuiltin");
				if (customIndex >= 0) return fail("exclusionAlreadyExists");
				if (!ExclusionNamePattern.test(name)) return fail("exclusionInvalidName");
				const next = ExclusionSeverities.find((candidate) => candidate === change.severity);
				if (next === undefined) return fail("exclusionInvalidSeverity");
				custom.push({ name, directory: change.directory, severity: next });
				done = "exclusionAddDone";
				break;
			}
			case "remove": {
				const removed = custom[customIndex];
				if (removed !== undefined) {
					custom.splice(customIndex, 1);
					severity = removed.severity;
					done = "exclusionRemoveDone";
					break;
				}
				if (builtin === undefined) return fail("exclusionNotFound");
				if (overrideIndex < 0) return fail("exclusionBuiltinNotRemovable");
				overrides.splice(overrideIndex, 1);
				severity = builtin.severity;
				done = "exclusionResetDone";
				break;
			}
		}

		const exclusions = {
			...(overrides.length > 0 ? { overrides } : {}),
			...(custom.length > 0 ? { custom } : {})
		};
		const next: WSCWorkspaceConfig = {
			...config,
			exclusions: Object.keys(exclusions).length > 0 ? exclusions : undefined
		};

		if (!validator.validate(WorkspaceConfigSchema, next).ok || this.exclusionsIssue(next.exclusions) !== undefined) {
			return fail("workspaceConfigInvalid");
		}

		if (!dryRun) json.write(file, next);
		return { ok: true, event: done, name, value: severity, file };
	}

	/**
	 * First contextual issue of the `exclusions` section of `.ws/wsc.json`,
	 * as a key path: overrides name builtin root exclusions, custom ones
	 * do not, no duplicates. Used by the workspace configuration load.
	 *
	 * Checked against every builtin WSC may apply (tools of every project
	 * type): an override stays valid while no project uses its tool.
	 */
	public exclusionsIssue(exclusions?: WorkspaceExclusionsConfig): string | undefined {
		const builtins = new Set(this._builtinSets(ProjectTypes).flatMap((set) => set.required.map((rule) => rule.name)));

		const overridden = new Set<string>();
		for (const [index, override] of (exclusions?.overrides ?? []).entries()) {
			if (!builtins.has(override.name) || overridden.has(override.name)) {
				return `exclusions.overrides.${index}.name`;
			}
			overridden.add(override.name);
		}

		const customs = new Set<string>();
		for (const [index, custom] of (exclusions?.custom ?? []).entries()) {
			if (builtins.has(custom.name) || customs.has(custom.name)) {
				return `exclusions.custom.${index}.name`;
			}
			customs.add(custom.name);
		}

		return undefined;
	}

	/**
	 * Builtin exclusions of the workspace root: WSC, package manager, common
	 * noise, and the tools of the project types in use (plus `upcomingTypes`).
	 */
	private _builtinRootExclusions(workspaceRoot: string, config: WSCWorkspaceConfig, upcomingTypes: readonly ProjectType[] = []): ExclusionSet[] {
		const inUse = this._ctx.managers.projects.list(workspaceRoot, config).entries.flatMap((entry) =>
			entry.state === "ok" ? [entry.config.type] : []);
		return this._builtinSets([...new Set([...inUse, ...upcomingTypes])]);
	}

	private _builtinSets(types: readonly ProjectType[]): ExclusionSet[] {
		return [
			WorkspaceExclusions,
			this._ctx.providers.packageManager.exclusions,
			CommonExclusions,
			...this._ctx.managers.toolchain.exclusions(types)
		];
	}

	/**
	 * Effective exclusions of the workspace root: builtins with the
	 * workspace overrides applied, then the workspace custom exclusions (when any).
	 */
	private _rootExclusions(workspaceRoot: string, config: WSCWorkspaceConfig, upcomingTypes: readonly ProjectType[] = []): ExclusionSet[] {
		const custom = this._customExclusions(config.exclusions);
		return [
			...this._applyOverrides(this._builtinRootExclusions(workspaceRoot, config, upcomingTypes), this._overrides(config.exclusions)),
			...(custom.required.length > 0 ? [custom] : [])
		];
	}

	private _overrides(exclusions?: WorkspaceExclusionsConfig): Map<string, ExclusionOverrideSeverity> {
		return new Map((exclusions?.overrides ?? []).map((override) => [override.name, override.severity]));
	}

	private _applyOverrides(sets: readonly ExclusionSet[], overrides: Map<string, ExclusionOverrideSeverity>): ExclusionSet[] {
		return sets.map((set) => ({
			...set,
			required: set.required.flatMap((rule) => {
				const severity = overrides.get(rule.name);
				if (severity === undefined) return [rule];
				if (severity === "off") return [];
				return [{ ...rule, severity }];
			})
		}));
	}

	private _customExclusions(exclusions?: WorkspaceExclusionsConfig): ExclusionSet {
		return {
			title: CustomExclusionsTitle,
			required: (exclusions?.custom ?? []).map((custom) => ({
				name: custom.name,
				directory: custom.directory,
				severity: custom.severity,
				reason: "exclusionReasonCustom"
			})),
			recommended: []
		};
	}

	/**
	 * Writes a new exclusion file in a directory. Overwrites: callers create only.
	 *
	 * @returns the written file, undefined when exclusions are unsupported.
	 */
	private _writeExclusions(dir: string, sets: readonly ExclusionSet[]): string | undefined {
		const { fs, path, versionControl } = this._ctx.providers;
		const ignore = versionControl.ignore;
		if (ignore === undefined) return undefined;

		const file = path.join(dir, ignore.fileName);
		fs.writeText(file, ignore.render(sets, ExclusionBlock));
		return file;
	}

	/**
	 * Checks that every required exclusion of the sets is applied in a directory.
	 * A missing file is reported with every exclusion missing.
	 *
	 * @returns the report, undefined when exclusions are unsupported.
	 */
	private _checkExclusions(dir: string, sets: readonly ExclusionSet[]): ExclusionReport | undefined {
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
	private _inspectExclusions(dir: string, patterns: readonly ExclusionPattern[]): { file: string; exists: boolean; inspection: ExclusionInspection } | undefined {
		const { fs, path, versionControl } = this._ctx.providers;
		const ignore = versionControl.ignore;
		if (ignore === undefined) return undefined;

		const file = path.join(dir, ignore.fileName);
		const exists = fs.exists(file);
		const content = exists ? fs.readText(file) : "";

		return { file, exists, inspection: ignore.inspect(content, patterns) };
	}

	/**
	 * Synchronizes the WSC block of the exclusion file of a directory.
	 * A missing file is created. Nothing is written when `dryRun`,
	 * when nothing changes, or when the markers are invalid.
	 *
	 * @returns the report, undefined when exclusions are unsupported.
	 */
	private _syncExclusions(dir: string, sets: readonly ExclusionSet[], dryRun: boolean): ExclusionSyncReport | undefined {
		const { fs, path, versionControl } = this._ctx.providers;
		const ignore = versionControl.ignore;
		if (ignore === undefined) return undefined;

		const file = path.join(dir, ignore.fileName);
		const exists = fs.exists(file);
		const content = exists ? fs.readText(file) : "";
		const synced = ignore.sync(content, sets, ExclusionBlock);

		if (!synced.ok) {
			return { ok: false, file, line: synced.line };
		}

		const changed = synced.content !== content;
		if (changed && !dryRun) fs.writeText(file, synced.content);

		return { ok: true, file, created: !exists, changed, added: synced.added, removed: synced.removed };
	}
}
