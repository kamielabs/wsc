import type { Nature, RuleSeverity } from "@types";

/**
 * THE NATURES: what an entry (a directory, a file) IS, whoever declares it.
 * Every referential entry carries one (field `nature`, @types ReferentialSpecs),
 * and so does every project concept (@data ProjectConcepts).
 *
 * The nature answers one question: does the version control keep it?
 *
 * | nature       | what it is                                           | examples                              | versioned | missingExclusion |
 * | ------------ | ---------------------------------------------------- | ------------------------------------- | --------- | ---------------- |
 * | source       | written by the dev, the work itself                  | ts/, js/ (project.sources)            | yes       | error            |
 * | config       | settings shared by everyone who clones the workspace | .ws/wsc.json, .pj/project.json        | yes       | error            |
 * | local        | state or settings of this machine only               | .ws/.state/                           | no        | warning          |
 * | generated    | produced by a tool, can be produced again            | dist/ (project.distribution)          | no        | warning          |
 * | dependencies | installed by the package manager from its lock file  | node_modules/                         | no        | error            |
 * | secret       | must never leave this machine                        | .env                                  | no        | error            |
 * | noise        | left by the system or an editor, useful to nobody    | .DS_Store, *.log, *.swp               | no        | warning          |
 *
 * How to choose between two close natures:
 * - config or local: would another dev need it after a clone? Yes: config. No: local.
 * - local or generated: can a command rebuild it from the sources? Yes: generated. No: local.
 * - local or secret: is it harmful if someone reads it? Yes: secret, whatever else it is.
 * - generated or dependencies: written by the package manager: dependencies.
 *
 * Fields:
 * - versioned: whether the version control keeps it. true: it must not be excluded
 *   (.gitignore); false: it must be.
 * - missingExclusion: default severity when the exclusions say the opposite of `versioned`:
 *   - versioned false and not excluded: it would be committed,
 *   - versioned true and excluded: it would be lost for everyone else.
 *   "error" where the mistake leaks a secret, floods the repository or loses work;
 *   "warning" where it only makes noise.
 *
 * Today the nature is only shown (ws check). `versioned` and `missingExclusion` are read by nobody yet:
 * they are for the exclusions of the vcs module.
 */
export const Natures = {
	source: { versioned: true, missingExclusion: "error" },
	config: { versioned: true, missingExclusion: "error" },
	local: { versioned: false, missingExclusion: "warning" },
	generated: { versioned: false, missingExclusion: "warning" },
	dependencies: { versioned: false, missingExclusion: "error" },
	secret: { versioned: false, missingExclusion: "error" },
	noise: { versioned: false, missingExclusion: "warning" }
} as const satisfies Record<Nature, { versioned: boolean; missingExclusion: RuleSeverity }>;
