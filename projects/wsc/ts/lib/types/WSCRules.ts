import type { RuleKinds, RuleSeverities } from "@data";
import type { LanguageManifestField, ProjectType, TextRef, ToolchainRunnable, ToolName } from "@types";

/**
 * Severity of a rule (error, warning, off).
 */
export type RuleSeverity = (typeof RuleSeverities)[number];

/**
 * Level a rule applies to: the workspace root, or each project.
 */
export type RuleScope = "workspace" | "project";

/**
 * Kinds of rules (see RuleKinds in @data for each one).
 */
export type RuleKind = keyof typeof RuleKinds;

/**
 * Id of a rule: stable, the name a developer overrides.
 * - workspace and project manifests: `workspace.manifest.name`, ...;
 * - a tool of a language: `<type>.<tool>.<config|projectConfig|devDependencies|builds>`;
 * - a package script of a language: `<type>.<runnable>.script[.content]`;
 * - a package manifest field of a language: `<type>.manifest.<field>`.
 */
export type RuleId =
	| "workspace.manifest.name"
	| "workspace.manifest.packageManager"
	| "project.manifest.name"
	| `${ProjectType}.${ToolName}.${"config" | "projectConfig" | "devDependencies" | "builds"}`
	| `${ProjectType}.${ToolchainRunnable}.${"script" | "script.content"}`
	| `${ProjectType}.manifest.${LanguageManifestField}`;

/**
 * A rule as carried by a finding: its id and its kind (default severity, level).
 */
export type RuleRef = {
	id: RuleId;
	kind: RuleKind;
};

/**
 * A rule of a workspace and what it guarantees (for `wsc rules list`).
 */
export type RuleDescription = {
	rule: RuleRef;
	description: TextRef;
};

/**
 * Where the severity of a rule comes from: its default for now,
 * the workspace or project overrides later.
 */
export type RuleSource = "default";

/**
 * One rule of `wsc rules list`.
 */
export type RuleEntry = {
	id: RuleId;
	scope: RuleScope;
	/** Default severity of the rule. */
	default: RuleSeverity;
	/** Severity WSC applies. */
	severity: RuleSeverity;
	source: RuleSource;
	description: TextRef;
};
