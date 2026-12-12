import { RulesManagerContext } from "@contexts";
import { RuleKinds } from "@data";
import { ruleDefaultSeverity, ruleRefs, ruleSeverity } from "@helpers";
import type { RuleDescription, RuleEntry, WSCWorkspaceConfig } from "@types";

/**
 * Rules WSC guarantees on the standard files of a workspace (`wsc rules`).
 *
 * A rule is one guarantee (a configuration file, a dev dependency, a
 * package script, a manifest field, ...) with a default severity. The
 * findings of the checks carry their rule; its severity decides whether
 * they are errors, warnings or left out (off). WSC invariants (valid WSC
 * configuration, project location, readable manifests, ...) are not rules.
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
	 * workspace and project manifests, then the toolchain of each type.
	 * Read only.
	 */
	public list(workspaceRoot: string, config: WSCWorkspaceConfig): RuleEntry[] {
		const manifests: RuleDescription[] = [
			{ rule: ruleRefs.workspaceName(), description: { key: "ruleWorkspaceName", values: {} } },
			{ rule: ruleRefs.workspacePin(), description: { key: "ruleWorkspacePin", values: {} } },
			{ rule: ruleRefs.projectName(), description: { key: "ruleProjectName", values: {} } }
		];

		return [...manifests, ...this._ctx.managers.toolchain.rules(workspaceRoot, config)].map(({ rule, description }) => ({
			id: rule.id,
			scope: RuleKinds[rule.kind].scope,
			default: ruleDefaultSeverity(rule),
			severity: ruleSeverity(rule),
			source: "default",
			description
		}));
	}
}
