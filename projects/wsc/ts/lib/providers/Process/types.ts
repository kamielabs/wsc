/**
 * A process to start: `command` with `args`, from `cwd`.
 */
export type ProcessRequest = {
	command: string;
	args: string[];
	/** Absolute working directory of the process. */
	cwd: string;
};

/**
 * Outcome of a process.
 * - exit: it ran and exited with a non-zero code;
 * - signal: it was stopped by a signal;
 * - spawn: it could not be started (`detail`: system reason).
 */
export type ProcessResult =
	| { ok: true }
	| { ok: false; reason: "exit"; code: number }
	| { ok: false; reason: "signal"; signal: string }
	| { ok: false; reason: "spawn"; detail: string };

/**
 * Outcome of a process whose output is read: as ProcessResult, with its
 * standard output when it succeeded.
 */
export type ProcessReadResult =
	| { ok: true; stdout: string }
	| Exclude<ProcessResult, { ok: true }>;
