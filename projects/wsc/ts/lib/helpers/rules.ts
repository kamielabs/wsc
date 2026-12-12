import { RuleKinds } from "@data";
import type { LanguageManifestField, ProjectType, RuleRef, RuleSeverity, TextRef, ToolchainRunnable, ToolName } from "@types";

/**
 * Builders of the rules carried by the findings of a check, one per kind
 * (ids: see RuleId). The only place rule ids are built.
 */
export const ruleRefs = {
	workspaceName: (): RuleRef => ({ id: "workspace.manifest.name", kind: "workspaceName" }),
	workspacePin: (): RuleRef => ({ id: "workspace.manifest.packageManager", kind: "workspacePin" }),
	projectName: (): RuleRef => ({ id: "project.manifest.name", kind: "projectName" }),
	toolConfig: (type: ProjectType, tool: ToolName): RuleRef => ({ id: `${type}.${tool}.config`, kind: "toolConfig" }),
	toolProjectConfig: (type: ProjectType, tool: ToolName): RuleRef => ({ id: `${type}.${tool}.projectConfig`, kind: "toolProjectConfig" }),
	toolDevDependencies: (type: ProjectType, tool: ToolName): RuleRef => ({ id: `${type}.${tool}.devDependencies`, kind: "toolDevDependencies" }),
	toolBuilds: (type: ProjectType, tool: ToolName): RuleRef => ({ id: `${type}.${tool}.builds`, kind: "toolBuilds" }),
	script: (type: ProjectType, runnable: ToolchainRunnable): RuleRef => ({ id: `${type}.${runnable}.script`, kind: "script" }),
	scriptContent: (type: ProjectType, runnable: ToolchainRunnable): RuleRef => ({ id: `${type}.${runnable}.script.content`, kind: "scriptContent" }),
	manifestField: (type: ProjectType, field: LanguageManifestField): RuleRef => ({ id: `${type}.manifest.${field}`, kind: "manifestField" })
};

/**
 * Default severity of a rule (its kind).
 */
export const ruleDefaultSeverity = (rule: RuleRef): RuleSeverity => RuleKinds[rule.kind].severity;

/**
 * Severity WSC applies to a rule: the single resolution point.
 * Defaults only for now; the workspace and project overrides come next (O2, O3).
 */
export const ruleSeverity = (rule: RuleRef): RuleSeverity => ruleDefaultSeverity(rule);

/**
 * Severity of a finding of a check: the one of its rule, error without
 * rule (WSC invariant).
 */
export const findingSeverity = (rule: RuleRef | undefined): RuleSeverity => rule === undefined ? "error" : ruleSeverity(rule);

/**
 * Renders one finding of a check, followed by the id of its rule when it
 * has one: the developer knows what to override.
 *
 * @param render - Renders a text (hooks: tools.i18n.text).
 */
export const findingText = (render: (text: TextRef) => string, item: TextRef, rule: RuleRef | undefined): string => {
	const text = render(item);
	return rule === undefined ? text : render({ key: "checkItemRule", values: { item: text, rule: rule.id } });
};
