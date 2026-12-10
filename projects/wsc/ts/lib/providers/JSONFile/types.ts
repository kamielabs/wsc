import type { ValidationIssue } from "@providers/Validator";

/**
 * Any value a JSON document can hold.
 *
 * An object member may be `undefined`: it is omitted when written
 * (optional keys of typed documents), never read back.
 */
export type JSONValue =
	| string
	| number
	| boolean
	| null
	| JSONValue[]
	| { [key: string]: JSONValue | undefined };

/**
 * Why a JSON file could not be read.
 *
 * - "missing": the file does not exist.
 * - "invalid.json": the file exists but its content is not valid JSON.
 */
export type JSONReadFailure = "missing" | "invalid.json";

/**
 * Why a JSON mutation was refused (the file is never written then).
 *
 * - "key.not.found": the key (or one of its parents) does not exist.
 * - "key.exists": add() on an existing key.
 * - "not.object": a parent on the key path is not an object.
 * - "deep.required": set() replacing an object by an object without { deep: true }.
 * - "not.array": addTo()/delFrom() on a non-array value.
 * - "value.exists": addTo() with a value already in the array (deep equality).
 * - "value.not.found": delFrom() with a value not in the array (deep equality).
 */
export type JSONMutationFailure =
	| "key.not.found"
	| "key.exists"
	| "not.object"
	| "deep.required"
	| "not.array"
	| "value.exists"
	| "value.not.found";

/**
 * Strict read: the parsed value is `unknown`, callers must validate it.
 */
export type JSONParseResult =
	| { ok: true; value: unknown }
	| { ok: false; reason: JSONReadFailure };

/**
 * Validated read: the value is proven by the schema.
 */
export type JSONReadResult<T> =
	| { ok: true; value: T }
	| { ok: false; reason: JSONReadFailure }
	| { ok: false; reason: "invalid.format"; issues: ValidationIssue[] };

/**
 * Value of a dotted key path.
 */
export type JSONGetResult =
	| { ok: true; value: unknown }
	| { ok: false; reason: JSONReadFailure | "key.not.found" | "not.object"; keyPath: string };

/**
 * Mutation result: the file is written only when ok.
 */
export type JSONMutationResult =
	| { ok: true }
	| { ok: false; reason: JSONReadFailure | JSONMutationFailure; keyPath: string };

/**
 * Options of set().
 */
export type JSONSetOptions = {
	/** Allow replacing an object by an object. */
	deep?: boolean;
};
