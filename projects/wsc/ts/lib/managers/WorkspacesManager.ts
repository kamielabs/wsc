import { WorkspacesManagerContext } from "@contexts";
import { isRecord } from "@helpers";
import {
	CommonExclusions,
	CustomExclusionsTitle,
	ExclusionNamePattern,
	ExclusionOverrideSeverities,
	ExclusionSeverities,
	ForbiddenPaths,
	UsersHomeRoot,
	WorkspaceConfigFile,
	WorkspaceEnvFile,
	WorkspaceEnvMode,
	WorkspaceEnvTemplate,
	WorkspaceExclusions,
	WorkspaceMarker,
	WorkspaceNamePattern,
	WorkspaceStateDir,
	WorkspaceStateExclusions,
	WSC_WORKSPACE_CONFIG_VERSION
} from "@data";
import { WorkspaceConfigSchema } from "@schemas";
import {
	ExclusionCustom,
	ExclusionListEntry,
	ExclusionOverride,
	ExclusionOverrideSeverity,
	ExclusionSet,
	WorkspaceExclusionsConfig,
	WSCheckResult,
	WSCWorkspaceConfig,
	WSExclusionChange,
	WSExclusionChangeResult,
	WSExclusionsResult,
	WSExclusionsSyncResult,
	WSInitRequest,
	WSInitResult,
	WSLoadResult
} from "@types";

export class WorkspacesManager {
	private constructor(
		private readonly _ctx: WorkspacesManagerContext
	) { }

	public static create(ctx: WorkspacesManagerContext) {
		return new WorkspacesManager(ctx);
	}

	public static createTest(ctx: WorkspacesManagerContext) {
		return new WorkspacesManager(ctx);
	}

	/**
	 * Initializes a new workspace.
	 *
	 * Never touches an existing non-empty directory: the root must be
	 * missing or empty. Validation happens entirely before any write.
	 *
	 * Creates:
	 * - <root>/.ws/wsc.json
	 * - <root>/.ws/<exclusion file> (excludes .state/, version control provider)
	 * - <root>/.ws/.state/
	 * - <root>/<exclusion file> (WSC + package manager exclusions)
	 * - <root>/.env (empty, owner read/write only)
	 * - <root>/<projectsPath>/
	 * - package manager files (provider)
	 */
	public init(request: WSInitRequest): WSInitResult {
		const { fs, json, packageManager, path } = this._ctx.providers;
		const { versionControl } = this._ctx.managers;
		const root = path.resolve(request.cwd, request.root);
		const name = request.name ?? path.basename(root);

		// 1. Validation (no side effect)
		if (!versionControl.supportsExclusions()) {
			return { ok: false, event: "versionControlExclusionsUnsupported", value: versionControl.name };
		}

		if (request.sandbox !== undefined && !path.contains(request.sandbox, root)) {
			return { ok: false, event: "workspaceInitOutsideSandbox", value: root };
		}

		const pathCheck = this._checkPath(root);
		if (pathCheck !== true) return pathCheck;

		if (!WorkspaceNamePattern.test(name)) {
			return { ok: false, event: "workspaceInitInvalidName", value: name };
		}

		const projectsRelative = this._projectsRelative(root, request.projectsPath);
		if (projectsRelative === undefined) {
			return { ok: false, event: "workspaceInitInvalidProjectsPath", value: request.projectsPath };
		}
		const projectsDir = path.resolve(root, projectsRelative);

		const rootExists = fs.exists(root);

		if (rootExists) {
			if (!fs.isDirectory(root)) {
				return { ok: false, event: "workspaceInitNotDirectory", value: root };
			}
			if (fs.exists(path.join(root, WorkspaceMarker))) {
				return { ok: false, event: "workspaceInitAlreadyManaged", value: root };
			}
			if (fs.readDir(root).length > 0) {
				return { ok: false, event: "workspaceInitNotEmpty", value: root };
			}
		}

		const config: WSCWorkspaceConfig = {
			version: WSC_WORKSPACE_CONFIG_VERSION,
			name,
			packageManager: packageManager.name,
			versionControl: versionControl.name,
			paths: {
				projects: projectsRelative
			}
		};

		if (request.dryRun) {
			return { ok: true, root, config, created: [] };
		}

		// 2. Creation
		const created: string[] = [];
		const wsDir = path.join(root, WorkspaceMarker);
		const stateDir = path.join(wsDir, WorkspaceStateDir);
		const configFile = path.join(wsDir, WorkspaceConfigFile);
		const envFile = path.join(root, WorkspaceEnvFile);

		fs.ensureDir(stateDir);
		if (!rootExists) created.push(root);
		created.push(wsDir, stateDir);

		json.write(configFile, config);
		created.push(configFile);

		for (const written of [
			versionControl.writeExclusions(wsDir, [WorkspaceStateExclusions]),
			versionControl.writeExclusions(root, this._rootExclusions())
		]) {
			if (written !== undefined) created.push(written);
		}

		fs.writeText(envFile, WorkspaceEnvTemplate);
		fs.setMode(envFile, WorkspaceEnvMode);
		created.push(envFile);

		fs.ensureDir(projectsDir);
		created.push(projectsDir);

		created.push(...packageManager.initWorkspace({
			root,
			name: config.name,
			projectsPath: config.paths.projects
		}));

		return { ok: true, root, config, created };
	}

	/**
	 * Checks the workspace health. Read only.
	 *
	 * For now: the version control exclusions WSC guarantees.
	 * - <root>: WSC + package manager required exclusions, with the
	 *   workspace overrides and custom exclusions applied
	 * - <root>/.ws: WSC internal state (not overridable)
	 *
	 * The workspace configuration must have been validated with load() first.
	 */
	public check(workspaceRoot: string, config: WSCWorkspaceConfig): WSCheckResult {
		const { path } = this._ctx.providers;
		const { versionControl } = this._ctx.managers;
		const root = path.resolve(workspaceRoot);

		const reports = [
			versionControl.checkExclusions(root, this._rootExclusions(config.exclusions)),
			versionControl.checkExclusions(path.join(root, WorkspaceMarker), [WorkspaceStateExclusions])
		];

		const exclusions = reports.filter((report) => report !== undefined);
		if (exclusions.length !== reports.length) {
			return { ok: false, event: "versionControlExclusionsUnsupported", value: versionControl.name };
		}

		return { ok: true, root, exclusions };
	}

	/**
	 * Lists everything about the exclusion files of the workspace. Read only.
	 *
	 * For each file (root, then `.ws/`):
	 * - managed: required exclusions with their effective severity, source and
	 *   state ("off" ones are listed, not checked);
	 * - recommended: exclusions WSC writes in its blocks, informative state;
	 * - unmanaged: every other meaningful line of the file, as written.
	 *
	 * The workspace configuration must have been validated with load() first.
	 */
	public exclusions(workspaceRoot: string, config: WSCWorkspaceConfig): WSExclusionsResult {
		const { path } = this._ctx.providers;
		const { versionControl } = this._ctx.managers;
		const root = path.resolve(workspaceRoot);
		const overrides = this._overrides(config.exclusions);

		const groups: { dir: string; sets: ExclusionSet[]; overridable: boolean }[] = [
			{ dir: root, sets: [...this._builtinRootExclusions(), this._customExclusions(config.exclusions)], overridable: true },
			{ dir: path.join(root, WorkspaceMarker), sets: [WorkspaceStateExclusions], overridable: false }
		];

		const entries: ExclusionListEntry[] = [];

		for (const group of groups) {
			const managed = group.sets.flatMap((set) => set.required.map((rule) => ({ set, rule })));
			const recommended = group.sets.flatMap((set) => set.recommended.map((pattern) => ({ set, pattern })));

			const inspected = versionControl.inspectExclusions(group.dir, [
				...managed.map((item) => item.rule),
				...recommended.map((item) => item.pattern)
			]);
			if (inspected === undefined) {
				return { ok: false, event: "versionControlExclusionsUnsupported", value: versionControl.name };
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
	 * The workspace configuration must have been validated with load() first.
	 */
	public syncExclusions(workspaceRoot: string, config: WSCWorkspaceConfig, dryRun: boolean): WSExclusionsSyncResult {
		const { path } = this._ctx.providers;
		const { versionControl } = this._ctx.managers;
		const root = path.resolve(workspaceRoot);

		const groups: { dir: string; sets: ExclusionSet[] }[] = [
			{ dir: root, sets: this._rootExclusions(config.exclusions) },
			{ dir: path.join(root, WorkspaceMarker), sets: [WorkspaceStateExclusions] }
		];

		// Dry run first: nothing is written unless every file can be synchronized.
		for (const group of groups) {
			const report = versionControl.syncExclusions(group.dir, group.sets, true);
			if (report === undefined) {
				return { ok: false, event: "versionControlExclusionsUnsupported", value: versionControl.name };
			}
			if (!report.ok) {
				return { ok: false, event: "exclusionsSyncInvalidMarkers", value: `${report.file}:${report.line}` };
			}
		}

		const reports: Extract<WSExclusionsSyncResult, { ok: true }>["reports"] = [];
		for (const group of groups) {
			const report = versionControl.syncExclusions(group.dir, group.sets, dryRun);
			if (report === undefined) {
				return { ok: false, event: "versionControlExclusionsUnsupported", value: versionControl.name };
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
	 * The workspace configuration must have been validated with load() first.
	 */
	public changeExclusions(workspaceRoot: string, config: WSCWorkspaceConfig, change: WSExclusionChange, dryRun: boolean): WSExclusionChangeResult {
		const { json, path, validator } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);
		const file = path.join(root, WorkspaceMarker, WorkspaceConfigFile);
		const { name } = change;
		const value = change.kind === "remove" ? "" : change.severity;
		const fail = (event: Extract<WSExclusionChangeResult, { ok: false }>["event"]): WSExclusionChangeResult =>
			({ ok: false, event, name, value, file });

		const builtin = this._builtinRootExclusions().flatMap((set) => set.required).find((rule) => rule.name === name);
		const overrides: ExclusionOverride[] = [...(config.exclusions?.overrides ?? [])];
		const custom: ExclusionCustom[] = [...(config.exclusions?.custom ?? [])];
		const overrideIndex = overrides.findIndex((override) => override.name === name);
		const customIndex = custom.findIndex((rule) => rule.name === name);

		let done: Extract<WSExclusionChangeResult, { ok: true }>["event"];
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

		if (!validator.validate(WorkspaceConfigSchema, next).ok || this._exclusionsIssue(next.exclusions) !== undefined) {
			return fail("workspaceConfigInvalid");
		}

		if (!dryRun) json.write(file, next);
		return { ok: true, event: done, name, value: severity, file };
	}

	/**
	 * Loads and strictly validates the workspace configuration (`.ws/wsc.json`).
	 * Read only.
	 *
	 * The file is entirely managed by WSC: any unknown key is an error.
	 * The workspace name is NOT compared to the directory name
	 * (renaming or moving a workspace must not break it).
	 */
	public load(workspaceRoot: string): WSLoadResult {
		const { json, path, validator } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);
		const file = path.join(root, WorkspaceMarker, WorkspaceConfigFile);

		const parsed = json.parse(file);
		if (!parsed.ok) {
			return {
				ok: false,
				event: parsed.reason === "missing" ? "workspaceConfigMissing" : "workspaceConfigInvalidJson",
				file,
				detail: ""
			};
		}

		const data = parsed.value;
		if (!isRecord(data)) {
			return { ok: false, event: "workspaceConfigInvalid", file, detail: "(root)" };
		}

		// Version first: another version may have another shape.
		if (data["version"] === undefined) {
			return { ok: false, event: "workspaceConfigInvalid", file, detail: "version" };
		}
		if (data["version"] !== WSC_WORKSPACE_CONFIG_VERSION) {
			return { ok: false, event: "workspaceConfigUnsupportedVersion", file, detail: JSON.stringify(data["version"]) };
		}

		const validated = validator.validate(WorkspaceConfigSchema, data);
		if (!validated.ok) {
			// Unknown keys first: the most likely cause (typo, other version).
			const issue = validated.issues.find((candidate) => candidate.kind === "unknown.key") ?? validated.issues[0];
			return {
				ok: false,
				event: issue?.kind === "unknown.key" ? "workspaceConfigUnknownKey" : "workspaceConfigInvalid",
				file,
				detail: issue === undefined || issue.path === "" ? "(root)" : issue.path
			};
		}

		// Contextual rule: projects directory normalized, inside the root, outside .ws/.
		const config = validated.value;
		if (this._projectsRelative(root, config.paths.projects) !== config.paths.projects) {
			return { ok: false, event: "workspaceConfigInvalid", file, detail: "paths.projects" };
		}

		// Contextual rule: overrides name builtin root exclusions, custom ones do not, no duplicates.
		const exclusionsIssue = this._exclusionsIssue(config.exclusions);
		if (exclusionsIssue !== undefined) {
			return { ok: false, event: "workspaceConfigInvalid", file, detail: exclusionsIssue };
		}

		return { ok: true, root, file, config };
	}

	/**
	 * Builtin exclusions of the workspace root (WSC, package manager, common noise).
	 */
	private _builtinRootExclusions(): ExclusionSet[] {
		return [WorkspaceExclusions, this._ctx.providers.packageManager.exclusions, CommonExclusions];
	}

	/**
	 * Effective exclusions of the workspace root: builtins with the
	 * workspace overrides applied, then the workspace custom exclusions (when any).
	 */
	private _rootExclusions(exclusions?: WorkspaceExclusionsConfig): ExclusionSet[] {
		const custom = this._customExclusions(exclusions);
		return [
			...this._applyOverrides(this._builtinRootExclusions(), this._overrides(exclusions)),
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
	 * First contextual issue of the exclusions section, as a key path.
	 */
	private _exclusionsIssue(exclusions?: WorkspaceExclusionsConfig): string | undefined {
		const builtins = new Set(this._builtinRootExclusions().flatMap((set) => set.required.map((rule) => rule.name)));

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
	 * Normalized projects path ("/" separated, relative to the root),
	 * or undefined when it is not a strict sub-directory of the root
	 * or when it lies inside `.ws/`.
	 */
	private _projectsRelative(root: string, projectsPath: string): string | undefined {
		const { path } = this._ctx.providers;
		const projectsDir = path.resolve(root, projectsPath);
		const relative = path.relative(root, projectsDir);

		if (
			relative === ""
			|| !path.contains(root, projectsDir)
			|| path.segments(relative)[0] === WorkspaceMarker
		) {
			return undefined;
		}

		return path.toPortable(relative);
	}

	private _checkPath(rootPath: string): WSInitResult | true {
		const { path, system } = this._ctx.providers;
		const normalized = path.resolve(rootPath);

		// The filesystem root is forbidden itself only, other system paths with their content.
		const isForbidden = ForbiddenPaths.some((entry) => {
			const forbidden = path.resolve(entry);
			const isFilesystemRoot = path.dirname(forbidden) === forbidden;
			return normalized === forbidden || (!isFilesystemRoot && path.contains(forbidden, normalized));
		});
		if (isForbidden) {
			return { ok: false, event: "workspaceInitForbiddenPath", value: normalized };
		}

		if (path.contains(UsersHomeRoot, normalized) && !path.contains(system.homeDir(), normalized)) {
			return { ok: false, event: "workspaceInitOutsideHome", value: normalized };
		}

		return true;
	}

}
