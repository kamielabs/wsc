/**
 * Result of a log file write.
 *
 * - "write.failed": the file or its directory could not be written
 *   (permissions, read-only filesystem, full disk...). `detail` holds
 *   the system message.
 */
export type LogFileAppendResult =
	| { ok: true }
	| { ok: false; reason: "write.failed"; detail: string };
