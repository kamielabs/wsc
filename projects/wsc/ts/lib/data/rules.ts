import type { RuleScope, RuleSeverity } from "@types";

/**
 * Severities of a rule, from the strictest:
 * - error: the check fails;
 * - warning: reported, not blocking;
 * - off: WSC no longer guarantees it (not checked).
 */
export const RuleSeverities = ["error", "warning", "off"] as const;

/**
 * Every kind of rule WSC guarantees on the standard files of a workspace,
 * with its level (the workspace root or each project) and its default
 * severity. The ids of the rules of a kind are built by the ruleRefs
 * helpers (@helpers/rules).
 *
 * Out of the rules (WSC invariants, never overridable): valid WSC
 * configuration files, project location and unique names, readable package
 * manifests, no other package manager pinned than the workspace one.
 */
export const RuleKinds = {
	/** `workspace.manifest.name`: the root package manifest declares the workspace name. */
	workspaceName: { scope: "workspace", severity: "error" },
	/** `workspace.manifest.packageManager`: the root package manifest pins the package manager. */
	workspacePin: { scope: "workspace", severity: "warning" },
	/** `project.manifest.name`: the package manifest of a project declares the project name. */
	projectName: { scope: "project", severity: "error" },
	/** `<type>.<tool>.config`: configuration files of a tool at the workspace root. */
	toolConfig: { scope: "workspace", severity: "error" },
	/** `<type>.<tool>.projectConfig`: configuration files of a tool in each project. */
	toolProjectConfig: { scope: "project", severity: "error" },
	/** `<type>.<tool>.devDependencies`: dev dependencies of a tool at the workspace root. */
	toolDevDependencies: { scope: "workspace", severity: "error" },
	/** `<type>.<tool>.builds`: dependency build decisions a tool needs. */
	toolBuilds: { scope: "workspace", severity: "error" },
	/** `<type>.<runnable>.script`: a required package script is declared. */
	script: { scope: "project", severity: "error" },
	/** `<type>.<runnable>.script.content`: a package script is the one WSC declares. */
	scriptContent: { scope: "project", severity: "warning" },
	/** `<type>.manifest.<field>`: a package manifest field the language needs. */
	manifestField: { scope: "project", severity: "error" }
} as const satisfies Record<string, { scope: RuleScope; severity: RuleSeverity }>;
