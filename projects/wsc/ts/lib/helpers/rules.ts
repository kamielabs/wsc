import { LanguageManifests, ProjectTypes, RuleKinds, ToolchainRunnables, ToolNames } from "@data";
import type { LanguageManifestField, ProjectType, RuleId, RuleOverrides, RuleRef, RuleSeverity, TextRef, ToolchainRunnable, ToolName } from "@types";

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
 * Every id the rule syntax allows (see RuleId), for every project type,
 * tool, runnable and manifest field WSC knows. Not every one of them is a
 * rule: `ts.vitest.config` is well formed, but vitest has no configuration
 * file (the registry is RulesManager.list).
 */
const RuleIdSyntax: readonly RuleId[] = [
	ruleRefs.workspaceName().id,
	ruleRefs.workspacePin().id,
	ruleRefs.projectName().id,
	...ProjectTypes.flatMap((type) => [
		...ToolNames.flatMap((tool) => [
			ruleRefs.toolConfig(type, tool).id,
			ruleRefs.toolProjectConfig(type, tool).id,
			ruleRefs.toolDevDependencies(type, tool).id,
			ruleRefs.toolBuilds(type, tool).id
		]),
		...ToolchainRunnables.flatMap((runnable) => [ruleRefs.script(type, runnable).id, ruleRefs.scriptContent(type, runnable).id]),
		...LanguageManifests[type].map(({ field }) => ruleRefs.manifestField(type, field).id)
	])
];

/**
 * Whether a value is a well formed rule id (`.ws/wsc.json` validation).
 */
export const isRuleId = (value: unknown): value is RuleId => RuleIdSyntax.some((id) => id === value);

/**
 * Default severity of a rule (its kind).
 */
export const ruleDefaultSeverity = (rule: RuleRef): RuleSeverity => RuleKinds[rule.kind].severity;

/**
 * Severity WSC applies to a rule: the single resolution point.
 * The workspace override (`rules` of `.ws/wsc.json`), else the default;
 * the project overrides come later (O3).
 */
export const ruleSeverity = (rule: RuleRef, overrides: RuleOverrides | undefined): RuleSeverity =>
	overrides?.[rule.id] ?? ruleDefaultSeverity(rule);

/**
 * Whether WSC still guarantees a rule: not off. What WSC writes for a rule
 * off (pj init) is left to the developer.
 */
export const ruleApplies = (rule: RuleRef, overrides: RuleOverrides | undefined): boolean => ruleSeverity(rule, overrides) !== "off";

/**
 * Severity of a finding of a check: the one of its rule, error without
 * rule (WSC invariant).
 */
export const findingSeverity = (rule: RuleRef | undefined, overrides: RuleOverrides | undefined): RuleSeverity =>
	rule === undefined ? "error" : ruleSeverity(rule, overrides);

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
