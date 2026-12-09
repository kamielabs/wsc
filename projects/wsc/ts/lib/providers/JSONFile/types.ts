/**
 * Strict JSON file read result.
 *
 * - "missing": the file does not exist.
 * - "invalid.json": the file exists but its content is not valid JSON.
 *
 * The parsed value is `unknown`: callers must validate it.
 */
export type JSONParseResult =
	| { ok: true; value: unknown }
	| { ok: false; reason: "missing" | "invalid.json" };
