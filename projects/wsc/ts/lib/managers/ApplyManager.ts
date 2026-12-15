import { ApplyManagerContext } from "@contexts";
import { FsWriteResult } from "@providers/FS";
import { WSCLedger, WSCOperation, WSCOperationResult } from "@types";

/**
 * Phase "apply": runs the operations in order, the only phase that writes.
 *
 * Stops at the first failure and reports done / failed / not attempted.
 * No rollback, no retry: the next run converges, its plan only holds
 * what is left.
 */
export class ApplyManager {
	private constructor(
		private readonly _ctx: ApplyManagerContext
	) { }

	public static create(ctx: ApplyManagerContext): ApplyManager {
		return new ApplyManager(ctx);
	}

	public static createTest(ctx: ApplyManagerContext): ApplyManager {
		return new ApplyManager(ctx);
	}

	/**
	 * @param root - Absolute workspace root.
	 * @param onResult - Called after each operation (report as it goes).
	 */
	public async apply(
		root: string,
		operations: readonly WSCOperation[],
		onResult: (result: WSCOperationResult) => Promise<void>
	): Promise<WSCLedger> {
		const done: WSCOperation[] = [];

		for (const [index, operation] of operations.entries()) {
			const written = this._run(root, operation);

			if (!written.ok) {
				await onResult({ operation, ok: false, detail: written.detail });
				return { done, failed: { operation, detail: written.detail }, notAttempted: operations.slice(index + 1) };
			}

			done.push(operation);
			await onResult({ operation, ok: true });
		}

		return { done, notAttempted: [] };
	}

	private _run(root: string, operation: WSCOperation): FsWriteResult {
		const { fs, path } = this._ctx.providers;
		const target = path.join(root, operation.path);

		switch (operation.kind) {
			case "createDirectory":
				return fs.createDirectory(target);
			case "writeFile":
				return fs.writeFile(target, operation.content);
		}
	}
}
