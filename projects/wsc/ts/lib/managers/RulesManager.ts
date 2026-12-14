import { RulesManagerContext } from "@contexts";
import { RuleKinds, RuleSeverities, WorkspaceConfigFile, WorkspaceMarker } from "@data";
import { ruleDefaultSeverity, ruleRefs, ruleSeverity } from "@helpers";
import { WorkspaceConfigSchema } from "@schemas";
import type { RuleChange, RuleChangeResult, RuleDescription, RuleEntry, RuleOverrides, WSCWorkspaceConfig } from "@types";

/**
 * Rules WSC guarantees on the standard files of a workspace (`wsc rules`).
 *
 * A rule is one guarantee (a configuration file, a dev dependency, a
 * package script, a manifest field, ...) with a default severity. The
 * findings of the checks carry their rule; its severity decides whether
 * they are errors, warnings or left out (off). WSC invariants (valid WSC
 * configuration, project location, readable manifests, ...) are not rules.
 *
 * The defaults belong to their owners (the toolchain for its tools and
 * languages, ...): this manager gathers them, and stores the severities
 * the developer sets (`rules` of `.ws/wsc.json`). The resolution itself is
 * the ruleSeverity helper (@helpers/rules), used by every check.
 *
 * Child of the workspace at business level: takes the workspace root and
 * configuration loaded by WorkspacesManager.
 */
export class RulesManager {
	private constructor(
		private readonly _ctx: RulesManagerContext
	) { }

	public static create(ctx: RulesManagerContext): RulesManager {
		return new RulesManager(ctx);
	}

	public static createTest(ctx: RulesManagerContext): RulesManager {
		return new RulesManager(ctx);
	}

	/**
	 * Every rule of the workspace, for every project type WSC knows: the
	 * workspace and project manifests, then the toolchain of each type,
	 * with the severity WSC applies and where it comes from. Read only.
	 */
	public list(workspaceRoot: string, config: WSCWorkspaceConfig): RuleEntry[] {
		return this._registry(workspaceRoot, config).map(({ rule, description }) => ({
			id: rule.id,
			scope: RuleKinds[rule.kind].scope,
			default: ruleDefaultSeverity(rule),
			severity: ruleSeverity(rule, config.rules),
			source: config.rules?.[rule.id] === undefined ? "default" : "workspace",
			description
		}));
	}

	/**
	 * First contextual issue of the `rules` section of `.ws/wsc.json`, as a
	 * key path: every overridden id is a rule of the registry (a well formed
	 * id may name no rule: `ts.vitest.config`). Used by the workspace
	 * configuration load.
	 */
	public overridesIssue(workspaceRoot: string, config: WSCWorkspaceConfig): string | undefined {
		const known = new Set<string>(this._registry(workspaceRoot, config).map(({ rule }) => rule.id));
		const unknown = Object.keys(config.rules ?? {}).find((id) => !known.has(id));
		return unknown === undefined ? undefined : `rules.${unknown}`;
	}

	/**
	 * Changes the workspace overrides in `.ws/wsc.json`:
	 * - set: the rule gets this severity; back to its default, the override is removed;
	 * - remove: the override is removed, the rule gets its default back.
	 *
	 * The new configuration is fully validated before being written: nothing
	 * is written on failure, nor when `dryRun` (validation only). An empty
	 * `rules` section is removed.
	 */
	public change(workspaceRoot: string, config: WSCWorkspaceConfig, change: RuleChange, dryRun: boolean): RuleChangeResult {
		const { json, path, validator } = this._ctx.providers;
		const root = path.resolve(workspaceRoot);
		const file = path.join(root, WorkspaceMarker, WorkspaceConfigFile);
		const { id } = change;
		const fail = (event: Extract<RuleChangeResult, { ok: false }>["event"], value: string): RuleChangeResult =>
			({ ok: false, event, id, value, file });

		const entry = this._registry(root, config).find(({ rule }) => rule.id === id);
		if (entry === undefined) return fail("ruleNotFound", "");

		const rule = entry.rule;
		const fallback = ruleDefaultSeverity(rule);
		const rules: RuleOverrides = { ...config.rules };
		delete rules[rule.id];

		let event: Extract<RuleChangeResult, { ok: true }>["event"];
		let value: string;

		if (change.kind === "set") {
			const severity = RuleSeverities.find((candidate) => candidate === change.severity);
			if (severity === undefined) return fail("ruleInvalidSeverity", change.severity);
			if (severity !== fallback) rules[rule.id] = severity;
			event = severity === fallback ? "ruleResetDone" : "ruleSetDone";
			value = severity;
		} else {
			if (config.rules?.[rule.id] === undefined) return fail("ruleNotOverridden", fallback);
			event = "ruleResetDone";
			value = fallback;
		}

		const next: WSCWorkspaceConfig = {
			...config,
			rules: Object.keys(rules).length > 0 ? rules : undefined
		};

		if (!validator.validate(WorkspaceConfigSchema, next).ok) {
			return fail("workspaceConfigInvalid", value);
		}

		if (!dryRun) json.write(file, next);
		return { ok: true, event, id, value, file };
	}

	/**
	 * The rules and what each one guarantees, gathered from their owners.
	 */
	private _registry(workspaceRoot: string, config: WSCWorkspaceConfig): RuleDescription[] {
		const manifests: RuleDescription[] = [
			{ rule: ruleRefs.workspaceName(), description: { key: "ruleWorkspaceName", values: {} } },
			{ rule: ruleRefs.workspacePin(), description: { key: "ruleWorkspacePin", values: {} } },
			{ rule: ruleRefs.projectName(), description: { key: "ruleProjectName", values: {} } }
		];

		return [...manifests, ...this._ctx.managers.toolchain.rules(workspaceRoot, config)];
	}
}
