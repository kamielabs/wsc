import { spawn } from "node:child_process";

import type { ProcessProvider, ProcessRequest, ProcessResult } from "@providers/Process";

/**
 * Default Node.js implementation of ProcessProvider (child_process.spawn).
 */
export class ProcessNodeProvider implements ProcessProvider {
	private constructor() { }

	public static create() {
		return new ProcessNodeProvider();
	}

	public static createTest() {
		return new ProcessNodeProvider();
	}

	public run(request: ProcessRequest): Promise<ProcessResult> {
		return new Promise((resolve) => {
			const child = spawn(request.command, request.args, { cwd: request.cwd, stdio: "inherit" });

			child.once("error", (error) => {
				resolve({ ok: false, reason: "spawn", detail: error.message });
			});

			child.once("close", (code, signal) => {
				if (signal !== null) {
					resolve({ ok: false, reason: "signal", signal });
					return;
				}
				resolve(code === 0 ? { ok: true } : { ok: false, reason: "exit", code: code ?? 1 });
			});
		});
	}
}
