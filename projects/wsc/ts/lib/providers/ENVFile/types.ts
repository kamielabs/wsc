import type { ValidationIssue } from "@providers/Validator";

export type ENVRecord = Record<string, string>;

/**
 * Why an ENV file could not be parsed strictly.
 *
 * - "invalid.line": a line is neither blank, a comment nor KEY=VALUE.
 * - "duplicate.key": the same variable is defined twice.
 *
 * `line` is 1-based.
 */
export type ENVParseFailure =
	| { ok: false; reason: "invalid.line"; line: number }
	| { ok: false; reason: "duplicate.key"; line: number; key: string };

/**
 * Strict parse: every variable of the file, unvalidated.
 * A missing file is an empty record.
 */
export type ENVParseResult =
	| { ok: true; value: ENVRecord }
	| ENVParseFailure;

/**
 * Validated read: the record is proven by the schema.
 */
export type ENVReadResult<T> =
	| { ok: true; value: T }
	| ENVParseFailure
	| { ok: false; reason: "invalid.format"; issues: ValidationIssue[] };
