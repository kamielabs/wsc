import type { ProcessReadResult, ProcessRequest, ProcessResult } from "@providers/Process";

/**
 * Process Provider
 *
 * The only place where WSC starts an external process.
 *
 * Responsibilities:
 * - Start a command and wait for its end.
 * - Let its output go straight to the terminal (stdin, stdout and stderr
 *   inherited): WSC never captures nor rewrites a tool output.
 * - Read the output of a short query command (e.g. `pnpm --version`):
 *   stdout captured, stderr inherited, no stdin.
 *
 * Design principles:
 * - No shell: the command and its arguments are given separately.
 * - No decision logic: which command to run belongs to the caller
 *   (in practice, the package manager provider only).
 */
export interface ProcessProvider {

	/**
	 * Starts the process and resolves once it has ended. Never rejects.
	 */
	run(request: ProcessRequest): Promise<ProcessResult>;

	/**
	 * Starts a query process and resolves with its standard output once it
	 * has ended. Never rejects.
	 */
	read(request: ProcessRequest): Promise<ProcessReadResult>;
}
