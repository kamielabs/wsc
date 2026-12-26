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
		const { diagnostics } = this._ctx.services;
		const { trace } = diagnostics;
		await trace.enter("ApplyManager.apply", { root, operations });

		const done: WSCOperation[] = [];

		for (const [index, operation] of operations.entries()) {
			const written = await this._runOperation(root, operation);

			if (!written.ok) {
				await onResult({ operation, ok: false, detail: written.detail });
				const notAttempted = operations.slice(index + 1);
				await diagnostics.debug({ key: "runApply", values: { done: String(done.length), failed: "1", notAttempted: String(notAttempted.length) } });
				return trace.result("ApplyManager.apply", { done, failed: { operation, detail: written.detail }, notAttempted });
			}

			done.push(operation);
			await onResult({ operation, ok: true });
		}

		await diagnostics.debug({ key: "runApply", values: { done: String(done.length), failed: "0", notAttempted: "0" } });
		return trace.result("ApplyManager.apply", { done, notAttempted: [] });
	}

	/** One operation on the disk. A creation is exclusive: it fails when something is already there. */
	private async _runOperation(root: string, operation: WSCOperation): Promise<FsWriteResult> {
		const { fs, path } = this._ctx.providers;
		const { trace } = this._ctx.services.diagnostics;
		const target = path.join(root, operation.path);
		await trace.enter("ApplyManager._runOperation", { kind: operation.kind, target });

		switch (operation.kind) {
			case "createDirectory":
				return trace.result("ApplyManager._runOperation", fs.createDirectory(target));
			case "writeFile":
				return trace.result("ApplyManager._runOperation", operation.change === "create"
					? fs.createFile(target, operation.content)
					: fs.writeFile(target, operation.content));
		}
	}
}
