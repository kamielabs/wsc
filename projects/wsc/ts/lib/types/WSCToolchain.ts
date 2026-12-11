import type { ToolchainCapabilities, ToolNames, ToolSpecs } from "@data";
import type { ProjectType, WSCProjectConfig } from "@types";

/**
 * A generic role of the toolchain (lint, ...), also the name of the
 * package script running it.
 */
export type ToolchainCapability = (typeof ToolchainCapabilities)[number];

/**
 * A tool WSC knows (eslint, ...).
 */
export type ToolName = (typeof ToolNames)[number];

/**
 * What a tool fills and for which languages.
 */
export type ToolSpec = {
	capability: ToolchainCapability;
	languages: readonly ProjectType[];
};

/**
 * Tools able to fill capability `C` for language `L` (from ToolSpecs).
 */
export type ToolFor<L extends ProjectType, C extends ToolchainCapability> = {
	[T in ToolName]: (typeof ToolSpecs)[T]["capability"] extends C
		? L extends (typeof ToolSpecs)[T]["languages"][number] ? T : never
		: never
}[ToolName];

/**
 * Requirement of a capability for a language.
 */
export type CapabilityRequirement = "required" | "optional";

/**
 * One capability of a language referential.
 */
export type CapabilityEntry<L extends ProjectType, C extends ToolchainCapability> =
	| { requirement: "n/a" }
	| { requirement: CapabilityRequirement; tool: ToolFor<L, C> };

/**
 * Referential of a language: every capability, with its requirement.
 */
export type LanguageReferential<L extends ProjectType> = {
	[C in ToolchainCapability]: CapabilityEntry<L, C>;
};

/**
 * Every language referential, one per project type.
 */
export type LanguageReferentials = {
	[L in ProjectType]: LanguageReferential<L>;
};

/**
 * A project the toolchain works on. `path`: relative to the workspace root.
 */
export type TCProject = {
	path: string;
	config: WSCProjectConfig;
};

/**
 * Why a project cannot run a capability.
 * - scriptMissing: the capability is required but its package script is missing;
 * - manifestUnreadable: the package manifest cannot be read.
 */
export type TCIssue =
	| { kind: "scriptMissing"; path: string; type: ProjectType; script: string; tool: ToolName; file: string }
	| { kind: "manifestUnreadable"; path: string; file: string };

/**
 * Why a project is skipped.
 * - notApplicable: the capability does not apply to its language;
 * - optionalMissing: the capability is optional and its script is absent.
 */
export type TCSkip = {
	reason: "notApplicable" | "optionalMissing";
	path: string;
	type: ProjectType;
	script: string;
};

/**
 * What a capability will do on a set of projects: the projects that run
 * it, the skipped ones, and the issues that forbid running at all.
 */
export type TCPlan = {
	capability: ToolchainCapability;
	run: TCProject[];
	skipped: TCSkip[];
	issues: TCIssue[];
};

/**
 * What a tool needs at the workspace root for a language. Declarative:
 * WSC writes what is missing, never rewrites what exists.
 */
export type ToolSetup = {
	/** Standard configuration files, relative to the workspace root. */
	files: { path: string; content: string }[];
	/** Dev dependencies of the workspace root package: name → version range. */
	devDependencies: Record<string, string>;
};

/**
 * What the workspace root misses for the tools of a language.
 * `files`: relative paths to create; `devDependencies`: missing ones only.
 */
export type TCSetupPlan =
	| { ok: true; type: ProjectType; files: { path: string; content: string }[]; devDependencies: Record<string, string> }
	| { ok: false; file: string };

/**
 * Toolchain finding of a check.
 * Errors: a missing configuration file, dev dependency or required script,
 * an unreadable package manifest. Warning: a script differing from the
 * referential (it may be customised on purpose).
 */
export type TCCheckIssue =
	| { kind: "configMissing"; type: ProjectType; tool: ToolName; file: string }
	| { kind: "devDependencyMissing"; type: ProjectType; tool: ToolName; name: string; file: string }
	| { kind: "scriptModified"; path: string; script: string; expected: string; found: string }
	| TCIssue;

/**
 * Toolchain check of a workspace (root setup) and of its projects (scripts).
 */
export type TCCheckResult = {
	errors: TCCheckIssue[];
	warnings: TCCheckIssue[];
};
