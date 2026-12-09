import type { ZodType } from "zod";

/**
 * Schema accepted by the Validator provider.
 *
 * The only place where the validation library leaks into types:
 * replacing zod means changing this alias, the provider implementation
 * and the schema declarations (@schemas), nothing else.
 */
export type ValidatorSchema<T> = ZodType<T>;

/**
 * One validation failure.
 *
 * - "unknown.key": the object holds a key the schema does not declare.
 * - "invalid": missing or wrong value.
 */
export type ValidationIssue = {
	kind: "unknown.key" | "invalid";
	/** Dotted path of the offending value, "" for the root. */
	path: string;
};

export type ValidationResult<T> =
	| { ok: true; value: T }
	| { ok: false; issues: ValidationIssue[] };
