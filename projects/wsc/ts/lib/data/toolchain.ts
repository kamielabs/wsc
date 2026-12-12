import type { ExclusionSet, LanguageComposites, LanguageReferentials, ProjectType, ToolSpec } from "@types";

/**
 * Capabilities run through a package script: each one is a CLI module
 * (`wsc lint`) and the name of the package script WSC runs for it
 * (`pnpm run lint`). Order: order of the scripts in package.json.
 */
export const ToolchainScriptCapabilities = ["lint", "typecheck", "test", "bundle"] as const;

/**
 * Capabilities WSC orchestrates: generic roles, independent of any tool
 * and any language. The script ones, plus the ones a project needs
 * without any package script:
 * - exec: runs the project TypeScript sources directly (scripts, dev runs),
 *   aliases included. No CLI module, no script: only set up and checked.
 */
export const ToolchainCapabilities = [...ToolchainScriptCapabilities, "exec"] as const;

/**
 * Composite verbs: a package script chaining the scripts of capabilities
 * (`build`: typecheck then bundle for ts). Each one is a CLI module
 * (`wsc build`) and a package script, like a script capability. Their
 * steps cite capabilities only (per language: LanguageCompositesData).
 */
export const ToolchainComposites = ["build"] as const;

/**
 * Everything WSC runs through a package script: capabilities and
 * composites (one CLI module each).
 */
export const ToolchainRunnables = [...ToolchainScriptCapabilities, ...ToolchainComposites] as const;

/**
 * Tools WSC knows. A tool fills one capability; its behaviour lives in
 * its provider (@providers/Tool).
 */
export const ToolNames = ["eslint", "tsc", "tsup", "tsx", "vitest"] as const;

/**
 * What each tool fills and for which languages: checked against the
 * language referentials at type level (a referential cannot name a tool
 * for a capability or a language it does not handle).
 */
export const ToolSpecs = {
	eslint: { capability: "lint", languages: ["ts"] },
	tsc: { capability: "typecheck", languages: ["ts"] },
	tsup: { capability: "bundle", languages: ["ts"] },
	tsx: { capability: "exec", languages: ["ts"] },
	vitest: { capability: "test", languages: ["ts"] }
} as const satisfies Record<(typeof ToolNames)[number], ToolSpec>;

/**
 * ESLint setup at the workspace root: its standard configuration file
 * and the dev dependencies it needs (version ranges kept by WSC).
 */
export const EslintSetup = {
	configFile: "eslint.config.mjs",
	devDependencies: {
		"@eslint/js": "^10.0.1",
		"eslint": "^10.17.0",
		"typescript": "^5.9.3",
		"typescript-eslint": "^8.75.0"
	}
} as const;

/**
 * TypeScript compiler setup (aligned on Core):
 * - workspace root: shared compiler options (`tsconfig.base.json`) and the
 *   Node runtime types (`tsconfig.node.json`), with their dev dependencies;
 * - project: `tsconfig.json` extending both, sources under `ts/`, tests
 *   under `tests/` (type-checked too, like Core).
 */
export const TscSetup = {
	baseFile: "tsconfig.base.json",
	nodeFile: "tsconfig.node.json",
	projectFile: "tsconfig.json",
	sourceDir: "ts",
	testsDir: "tests",
	compilerOptions: {
		declaration: true,
		target: "ES2022",
		module: "ES2022",
		moduleResolution: "bundler",
		strict: true,
		skipLibCheck: true,
		noUncheckedIndexedAccess: true,
		exactOptionalPropertyTypes: true,
		resolveJsonModule: true,
		allowJs: false
	},
	devDependencies: {
		"@types/node": "^26.6.12",
		"typescript": "^5.9.3"
	}
} as const;

/**
 * tsx setup: its dev dependency at the workspace root, and the build script
 * of esbuild (its dependency) allowed (kame 2026-12-12).
 */
export const TsxSetup = {
	devDependencies: {
		"tsx": "^4.23.15"
	},
	dependencyBuilds: {
		"esbuild": true
	}
} as const;

/**
 * tsup setup (bundle, aligned on Core): project `tsup.config.ts` (ESM
 * bundle of `ts/index.ts` with declarations, in `dist/`), its dev
 * dependency at the workspace root, and the build script of esbuild (its
 * dependency) allowed.
 */
export const TsupSetup = {
	projectFile: "tsup.config.ts",
	entry: "ts/index.ts",
	outDir: "dist",
	devDependencies: {
		"tsup": "^9.0.0"
	},
	dependencyBuilds: {
		"esbuild": true
	}
} as const;

/**
 * tsup exclusions at the workspace root: its build output, in every project.
 * Builtin root exclusions while a project type using tsup is in the
 * workspace, overridable like any builtin (`wsc vcs exclusions set dist off`).
 */
export const TsupExclusions: ExclusionSet = {
	title: "tsup",
	required: [{
		name: "dist",
		directory: true,
		severity: "warning",
		reason: "exclusionReasonBuildOutput"
	}],
	recommended: []
};

/**
 * Vitest setup: its dev dependency at the workspace root. No configuration
 * file: Vitest defaults find the `*.test.ts` files of the project.
 */
export const VitestSetup = {
	devDependencies: {
		"vitest": "^5.1.2"
	}
} as const;

/**
 * Package manifest fields every project of a language must declare, per
 * language (ts: ES modules, required by tsup bundles and Core-like code).
 * Written by `projects init`, a different value is a check error
 * (rule `<type>.manifest.<field>`).
 */
export const LanguageManifests = {
	ts: [{ field: "type", value: "module" }]
} as const satisfies Record<ProjectType, readonly { field: string; value: string }[]>;

/**
 * Starting files of a new project, per language, relative to the project:
 * written once by `projects init`, never checked (the sources are yours).
 */
export const LanguageSkeletons = {
	ts: [{ path: "ts/index.ts", content: "export {};\n" }]
} as const satisfies Record<ProjectType, readonly { path: string; content: string }[]>;

/**
 * Language referentials: for each project type, each capability is
 * required, optional or not applicable, with the tool that fills it.
 */
export const LanguageReferentialsData: LanguageReferentials = {
	ts: {
		lint: { requirement: "required", tool: "eslint" },
		typecheck: { requirement: "required", tool: "tsc" },
		test: { requirement: "required", tool: "vitest" },
		bundle: { requirement: "required", tool: "tsup" },
		exec: { requirement: "required", tool: "tsx" }
	}
};

/**
 * Composite verbs per language: required, optional or not applicable, with
 * their steps (capabilities run in order, stopping at the first failure).
 */
export const LanguageCompositesData: LanguageComposites = {
	ts: {
		build: { requirement: "required", steps: ["typecheck", "bundle"] }
	}
};
