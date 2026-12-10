import type { VersionControlNames } from "@data";

/**
 * Supported version controls, persisted in the workspace configuration.
 */
export type VersionControlName = (typeof VersionControlNames)[number];

/**
 * Parsed meaningful line of a `.gitignore` file (blank lines and comments skipped).
 */
export type GitIgnoreLine = {
	/** 1-based line number in the file. */
	number: number;
	/** Line as written, trailing spaces removed. */
	text: string;
	/** Line starts with "!" (re-includes). */
	negated: boolean;
	/** Normalized pattern. */
	pattern: string;
};
