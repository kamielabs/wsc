import type { LanguageManifests, ToolchainCapabilities, ToolchainComposites, ToolchainRunnables, ToolchainScriptCapabilities, ToolNames, ToolSpecs } from "@data";
import type { ProjectType, RuleRef, WSCProjectConfig } from "@types";

/**
 * A generic role of the toolchain (lint, typecheck, exec, ...).
 */
export type ToolchainCapability = (typeof ToolchainCapabilities)[number];

/**
 * A capability run through a package script named after it (lint, ...).
 */
export type ToolchainScriptCapability = (typeof ToolchainScriptCapabilities)[number];

/**
 * A composite verb (build, ...): a package script chaining capabilities.
 */
export type ToolchainComposite = (typeof ToolchainComposites)[number];

/**
 * What WSC runs through a package script: a script capability or a composite.
 */
export type ToolchainRunnable = (typeof ToolchainRunnables)[number];

/**
 * A package manifest field a language needs (ts: type).
 */
export type LanguageManifestField = (typeof LanguageManifests)[ProjectType][number]["field"];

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
 * One composite verb of a language: its steps, script capabilities only.
 */
export type CompositeEntry =
	| { requirement: "n/a" }
	| { requirement: CapabilityRequirement; steps: readonly ToolchainScriptCapability[] };

/**
 * Composite verbs of every language.
 */
export type LanguageComposites = {
	[L in ProjectType]: { [C in ToolchainComposite]: CompositeEntry };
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
	| { kind: "scriptMissing"; path: string; type: ProjectType; script: string; by: string; file: string; rule: RuleRef }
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
	capability: ToolchainRunnable;
	run: TCProject[];
	skipped: TCSkip[];
	issues: TCIssue[];
};

/**
 * A file a tool or a language needs: path and initial content.
 */
export type TCFile = { path: string; content: string };

/**
 * Where the tools are set up: the projects directory (relative to the
 * workspace root) and the way back from a project to the root (portable,
 * e.g. "../.."). Projects are direct children of the projects directory.
 */
export type ToolLayout = {
	projectsPath: string;
	rootFromProject: string;
};

/**
 * What a tool needs for a language. Declarative: WSC writes what is
 * missing, never rewrites what exists.
 */
export type ToolSetup = {
	/** Standard configuration files, relative to the workspace root. */
	files: TCFile[];
	/** Configuration files of each project, relative to the project (written by `projects init`). */
	projectFiles: TCFile[];
	/** Dev dependencies of the workspace root package: name → version range. */
	devDependencies: Record<string, string>;
	/** Dependencies whose build (install) script the tool needs decided: name → allowed. */
	dependencyBuilds: Record<string, boolean>;
};

/**
 * What the workspace root misses for the tools of a language.
 * `files`: relative paths to create; `devDependencies`: missing ones only.
 */
export type TCSetupPlan =
	| {
		ok: true;
		type: ProjectType;
		files: TCFile[];
		devDependencies: Record<string, string>;
		dependencyBuilds: Record<string, boolean>;
		/** Where the dependency build decisions are recorded (for messages). */
		buildsSetting: { file: string; key: string };
	}
	| { ok: false; file: string };

/**
 * Toolchain finding of a check, with the rule it breaks: a missing
 * configuration file (root or project), dev dependency, dependency build
 * decision or required script, a manifest field, a script differing from
 * the referential. An unreadable package manifest breaks no rule (WSC
 * invariant): always an error.
 */
export type TCCheckIssue =
	| { kind: "configMissing"; type: ProjectType; tool: ToolName; file: string; rule: RuleRef }
	| { kind: "projectConfigMissing"; path: string; type: ProjectType; tool: ToolName; file: string; rule: RuleRef }
	| { kind: "devDependencyMissing"; type: ProjectType; tool: ToolName; name: string; file: string; rule: RuleRef }
	| { kind: "dependencyBuildMissing"; type: ProjectType; tool: ToolName; name: string; file: string; key: string; rule: RuleRef }
	| { kind: "scriptModified"; path: string; script: string; expected: string; found: string; rule: RuleRef }
	| { kind: "manifestFieldMismatch"; path: string; type: ProjectType; file: string; field: string; expected: string; found: string; rule: RuleRef }
	| TCIssue;

/**
 * Toolchain check of a workspace (root setup) and of its projects (scripts),
 * sorted by the severity of the rule of each finding (off: left out).
 */
export type TCCheckResult = {
	errors: TCCheckIssue[];
	warnings: TCCheckIssue[];
};
