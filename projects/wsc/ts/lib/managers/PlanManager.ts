import { PlanManagerContext } from "@contexts";
import { deepEqual, ReferentialChecks } from "@helpers";
import { ForbiddenPaths, UsersHomeRoot } from "@data";
import {
	ReferentialEntryCheck,
	WSCFinding,
	WSCGap,
	WSCObserved,
	WSCOperation,
	WSCPlan,
	WSCRealResource,
	WSCReferentialChange,
	WSCRuleOverrides,
	WSCSeveritySource,
	WSCState,
	WSCWanted,
	WSCWantedResource
} from "@types";

/**
 * Phase "plan": the gap between wanted and real state, as ordered
 * operations, or a refusal. Never touches the machine.
 *
 * 1. Preconditions of the referential change (e.g. ws init: an empty,
 *    unmanaged directory, outside system paths and other users' homes).
 * 2. Gaps, resource by resource: missing (absent, when its absence is a gap),
 *    wrongKind (another kind on disk), contentDiffers (a file declared
 *    sameContent whose content WSC owns, with another meaning: JSON compared value by value, the dev's
 *    formatting is never a gap), or none. An absent resource whose
 *    absence counts as empty (whenAbsent "empty") has no gap: listed in absentEmpty.
 * 3. Findings: each gap with its rule (the entry name), the check that found
 *    it (exists: missing, wrongKind; sameContent: contentDiffers) and the severity of
 *    this check, unless .ws/rules.json overrides it (overridable checks only,
 *    verified by the referential: none in the WSC base).
 * 4. Operations: missing → create, contentDiffers → update; none for
 *    wrongKind (WSC never writes over it) nor for a rule set to "off".
 *    A wrongKind refuses the whole plan of a change that writes (ws init).
 * 5. Order: an operation runs once its parent directory exists, or is
 *    created by an earlier operation.
 * 6. Ignored: entries found inside a declared directory that nobody
 *    declares (a project directory is known: its own entries check it);
 *    WSC only checks what it declares, they are just listed.
 *
 * A wanted resource the state phase did not read is a bug of WSC (both come from
 * the same active entries): the plan is refused, never guessed (planResourceNotRead).
 *
 * Two axes, never mixed: whenAbsent is the model (fixed by the declarer),
 * the severity is the dev's opinion on a gap (rules.json).
 */
export class PlanManager {
	private constructor(
		private readonly _ctx: PlanManagerContext
	) { }

	public static create(ctx: PlanManagerContext): PlanManager {
		return new PlanManager(ctx);
	}

	public static createTest(ctx: PlanManagerContext): PlanManager {
		return new PlanManager(ctx);
	}

	/**
	 * @param subject - The referential change of a writing command, or what an observing command looks at.
	 * @param rules - Severity overrides of the workspace (.ws/rules.json; none for a new workspace).
	 */
	public async buildPlan(subject: WSCReferentialChange | WSCObserved, rules: WSCRuleOverrides, state: WSCState, wanted: WSCWanted): Promise<WSCPlan> {
		const { diagnostics } = this._ctx.services;
		const { trace } = diagnostics;
		await trace.enter("PlanManager.buildPlan", { subject: subject.kind, rules });

		const refusal = await this._getPreconditionRefusal(subject, state);
		if (refusal !== undefined) return trace.result("PlanManager.buildPlan", refusal);

		const findings: WSCFinding[] = [];
		const operations: WSCOperation[] = [];
		const absentEmpty: string[] = [];
		for (const resource of wanted.resources) {
			const real = state.resources.find((candidate) => candidate.path === resource.path);
			if (real === undefined) {
				return trace.result("PlanManager.buildPlan", { ok: false, event: "planResourceNotRead", path: resource.path });
			}
			if (!real.found && resource.whenAbsent === "empty") {
				absentEmpty.push(resource.path);
				continue;
			}

			const found = await this._getGap(resource, real);
			if (found === undefined) continue;
			const { gap, check } = found;

			if (gap === "wrongKind" && this._canWrite(subject)) {
				return trace.result("PlanManager.buildPlan", { ok: false, event: "planResourceConflict", path: resource.path });
			}

			const finding = await this._buildFinding(resource, gap, check, rules);
			findings.push(finding);

			const operation = await this._getOperation(resource, gap);
			if (operation !== undefined && finding.severity !== "off") operations.push(operation);
		}

		const ordered = await this._orderOperations(operations, state);
		if (!ordered.ok) return trace.result("PlanManager.buildPlan", ordered);

		const ignored = await this._getIgnoredEntries(state, wanted);
		await diagnostics.debug({
			key: "runPlan",
			values: { findings: String(findings.length), operations: String(ordered.operations.length), absentEmpty: String(absentEmpty.length) }
		});
		return trace.result("PlanManager.buildPlan", {
			ok: true,
			root: wanted.root,
			findings,
			operations: ordered.operations,
			absentEmpty,
			ignored
		});
	}

	/** Why the change is refused before any comparison; undefined: nothing prevents it. */
	private async _getPreconditionRefusal(change: WSCReferentialChange | WSCObserved, state: WSCState): Promise<Extract<WSCPlan, { ok: false }> | undefined> {
		await this._ctx.services.diagnostics.trace.enter("PlanManager._getPreconditionRefusal", { change: change.kind, rootEntries: state.rootEntries });
		const { path, system } = this._ctx.providers;

		switch (change.kind) {
			case "currentWorkspace":
				return undefined;

			case "createWorkspace": {
				const root = path.resolve(change.root);

				if (change.enclosing !== undefined) {
					return { ok: false, event: "workspaceInitAlreadyManaged", path: change.enclosing };
				}

				const forbidden = ForbiddenPaths.some((entry) => {
					const isFilesystemRoot = path.dirname(entry) === entry;
					return root === entry || (!isFilesystemRoot && path.contains(entry, root));
				});
				if (forbidden) {
					return { ok: false, event: "workspaceInitForbiddenPath", path: root };
				}

				if (path.contains(UsersHomeRoot, root) && !path.contains(system.homeDir(), root)) {
					return { ok: false, event: "workspaceInitOutsideHome", path: root };
				}

				if (state.rootEntries.length > 0) {
					return { ok: false, event: "workspaceInitNotEmpty", path: root };
				}

				return undefined;
			}
		}
	}

	/**
	 * Whether the command may write (a change), or only observes. Not whether there is something to write.
	 */
	private _canWrite(subject: WSCReferentialChange | WSCObserved): boolean {
		switch (subject.kind) {
			case "createWorkspace": return true;
			case "currentWorkspace": return false;
		}
	}

	/**
	 * The gap between `resource` and what the disk holds, with the check of the
	 * entry that found it; undefined when there is none.
	 * (An absent resource that counts as empty never gets here.)
	 */
	private async _getGap(resource: WSCWantedResource, real: WSCRealResource): Promise<{ gap: WSCGap; check: ReferentialEntryCheck } | undefined> {
		const { trace } = this._ctx.services.diagnostics;
		await trace.enter("PlanManager._getGap", { path: resource.path, found: real.found });

		const [exists] = resource.check;
		if (!real.found) return trace.result("PlanManager._getGap", { gap: "missing", check: exists });
		if (!ReferentialChecks.exists(resource.kind === "directory" ? "dir" : "file", real.kind).ok) {
			return trace.result("PlanManager._getGap", { gap: "wrongKind", check: exists });
		}

		const sameContent = resource.check.find((check) => check.kind === "sameContent");
		if (sameContent !== undefined && resource.kind === "file" && resource.content.owner === "wsc" && real.kind === "file") {
			await trace.action({ key: "traceCompareContent", values: { path: resource.path } });
			if (!this._isSameJson(real.content, resource.content.value)) {
				return trace.result("PlanManager._getGap", { gap: "contentDiffers", check: sameContent });
			}
		}

		await trace.action({ key: "traceNoGap", values: { path: resource.path } });
		return undefined;
	}

	/**
	 * Whether a file on disk means the same JSON as `wanted`: parsed, then
	 * compared value by value (layout, indentation, key order ignored).
	 * An unreadable JSON file never means the same.
	 */
	private _isSameJson(text: string, wanted: unknown): boolean {
		let parsed: unknown;
		try {
			parsed = JSON.parse(text);
		} catch {
			return false;
		}
		return deepEqual(parsed, wanted);
	}

	/**
	 * The finding of a gap: rule id = the entry name; severity = override of
	 * this check in .ws/rules.json if any, else the severity of the check.
	 */
	private async _buildFinding(resource: WSCWantedResource, gap: WSCGap, check: ReferentialEntryCheck, rules: WSCRuleOverrides): Promise<WSCFinding> {
		const { trace } = this._ctx.services.diagnostics;
		await trace.enter("PlanManager._buildFinding", { rule: resource.rule, gap, check: check.kind });

		const overridden = rules.severities[resource.rule]?.[check.kind];
		const severity = overridden ?? check.severity;
		const source: WSCSeveritySource = overridden === undefined ? { from: "referential" } : { from: "rules", file: rules.file };
		return trace.result("PlanManager._buildFinding", { path: resource.path, kind: resource.kind, nature: resource.nature, gap, rule: resource.rule, check: check.kind, severity, source });
	}

	/**
	 * The operation that closes a gap; none for wrongKind (WSC never writes
	 * over it) nor for a file whose content the dev owns (WSC never writes it).
	 */
	private async _getOperation(resource: WSCWantedResource, gap: WSCGap): Promise<WSCOperation | undefined> {
		await this._ctx.services.diagnostics.trace.enter("PlanManager._getOperation", { path: resource.path, gap });

		if (resource.kind === "directory") {
			return gap === "missing" ? { kind: "createDirectory", path: resource.path, by: "wsc" } : undefined;
		}
		if (resource.content.owner === "dev") return undefined;

		switch (gap) {
			case "missing":
				return { kind: "writeFile", path: resource.path, content: resource.content.text, change: "create", by: "wsc" };
			case "contentDiffers":
				return { kind: "writeFile", path: resource.path, content: resource.content.text, change: "update", by: "wsc" };
			case "wrongKind":
				return undefined;
		}
	}

	/**
	 * Entries found inside a declared directory, declared by nobody
	 * (relative paths, a directory ends with "/" only when declared as one).
	 */
	private async _getIgnoredEntries(state: WSCState, wanted: WSCWanted): Promise<string[]> {
		await this._ctx.services.diagnostics.trace.enter("PlanManager._getIgnoredEntries", { knownProjectDirs: wanted.knownProjectDirs });

		const declared = new Set([...wanted.resources.map((resource) => resource.path), ...wanted.knownProjectDirs]);
		const ignored: string[] = [];
		for (const real of state.resources) {
			if (!real.found || real.kind !== "directory") continue;
			for (const entry of real.entries) {
				const path = real.path + entry;
				const known = declared.has(path) || declared.has(path + "/");
				if (!known) ignored.push(path);
			}
		}
		return ignored;
	}

	/**
	 * Orders the operations by their precondition: the parent directory
	 * (the root itself, a directory found on disk, or one created earlier).
	 */
	private async _orderOperations(operations: WSCOperation[], state: WSCState): Promise<{ ok: true; operations: WSCOperation[] } | Extract<WSCPlan, { ok: false }>> {
		await this._ctx.services.diagnostics.trace.enter("PlanManager._orderOperations", { paths: operations.map((operation) => operation.path) });

		const available = new Set(state.resources
			.filter((resource) => resource.found && resource.kind === "directory")
			.map((resource) => resource.path));
		const pending = [...operations];
		const ordered: WSCOperation[] = [];

		while (pending.length > 0) {
			const index = pending.findIndex((operation) => {
				const parent = this._getParentDirectory(operation.path);
				return parent === "" || available.has(parent);
			});
			const next = index === -1 ? undefined : pending.splice(index, 1)[0];
			if (next === undefined) {
				return { ok: false, event: "planOrderImpossible", path: pending[0]?.path ?? "" };
			}
			ordered.push(next);
			if (next.kind === "createDirectory") available.add(next.path);
		}

		return { ok: true, operations: ordered };
	}

	/**
	 * Parent directory of a relative path ("" = the workspace root).
	 * ".ws/wsc.json" → ".ws/", ".ws/.state/" → ".ws/", ".ws/" → "".
	 */
	private _getParentDirectory(relative: string): string {
		const trimmed = relative.endsWith("/") ? relative.slice(0, -1) : relative;
		const slash = trimmed.lastIndexOf("/");
		return slash === -1 ? "" : trimmed.slice(0, slash + 1);
	}
}
