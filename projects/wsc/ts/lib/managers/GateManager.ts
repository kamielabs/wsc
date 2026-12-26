import { GateManagerContext } from "@contexts";
import { ReferentialHelpers } from "@helpers";
import { WSCGateResult, WSCGateSettings, WSCLock, WSCReferentialChange } from "@types";

/**
 * Phase "gate": the green light before anything is written.
 *
 * - -n/--dry-run: stops here, the plan was shown, nothing is written;
 * - -y/--yes: confirmed, nobody is asked;
 * - quiet console or no interactive terminal: nobody can be asked → refused;
 * - otherwise the question is asked ("no" by default).
 *
 * Lock: a workspace being created is locked by the exclusive creation of
 * its marker (.ws/), the first operation of the plan.
 */
export class GateManager {
	private constructor(
		private readonly _ctx: GateManagerContext
	) { }

	public static create(ctx: GateManagerContext): GateManager {
		return new GateManager(ctx);
	}

	public static createTest(ctx: GateManagerContext): GateManager {
		return new GateManager(ctx);
	}

	public async gate(change: WSCReferentialChange, settings: WSCGateSettings, question: string): Promise<WSCGateResult> {
		const { diagnostics } = this._ctx.services;
		const { trace } = diagnostics;
		await trace.enter("GateManager.gate", { change, settings });

		if (settings.dryRun) {
			await diagnostics.debug({ key: "runGateDryRun", values: {} });
			return trace.result("GateManager.gate", { ok: false, reason: "dryRun" });
		}

		const lock = await this._buildLock(change);

		if (settings.yes) {
			await diagnostics.debug({ key: "runGateByYes", values: { path: lock.path } });
			return trace.result("GateManager.gate", { ok: true, by: "yes", lock });
		}

		if (settings.quiet || !this._ctx.providers.prompt.isInteractive()) {
			await diagnostics.debug({ key: "runGateCannotAsk", values: {} });
			return trace.result("GateManager.gate", { ok: false, reason: "refused", event: "confirmationRequired" });
		}

		await trace.action({ key: "traceAskUser", values: {} });
		if (!await this._ctx.providers.prompt.confirm(question)) {
			await diagnostics.debug({ key: "runGateDeclined", values: {} });
			return trace.result("GateManager.gate", { ok: false, reason: "refused", event: "confirmationDeclined" });
		}
		await diagnostics.debug({ key: "runGateByUser", values: { path: lock.path } });
		return trace.result("GateManager.gate", { ok: true, by: "user", lock });
	}

	/** How the workspace is locked during apply. Describes the lock, takes nothing: the first operation of ApplyManager does. */
	private async _buildLock(change: WSCReferentialChange): Promise<WSCLock> {
		await this._ctx.services.diagnostics.trace.enter("GateManager._buildLock", { change: change.kind });

		switch (change.kind) {
			case "createWorkspace":
				return { kind: "markerCreation", path: `${ReferentialHelpers.markers().workspace}/` };
		}
	}
}
