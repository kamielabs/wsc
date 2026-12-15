/**
 * Result of a checked filesystem write: never throws, the failure is returned.
 *
 * - "exists": the target already exists (exclusive creation).
 * - "failed": any other failure; detail is the system message as is.
 */
export type FsWriteResult =
	| { ok: true }
	| { ok: false; reason: "exists" | "failed"; detail: string };
