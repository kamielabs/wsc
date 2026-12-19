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
		if (settings.dryRun) {
			return { ok: false, reason: "dryRun" };
		}

		const lock = this._lock(change);

		if (settings.yes) {
			return { ok: true, by: "yes", lock };
		}

		if (settings.quiet || !this._ctx.providers.prompt.isInteractive()) {
			return { ok: false, reason: "refused", event: "confirmationRequired" };
		}

		return await this._ctx.providers.prompt.confirm(question)
			? { ok: true, by: "user", lock }
			: { ok: false, reason: "refused", event: "confirmationDeclined" };
	}

	private _lock(change: WSCReferentialChange): WSCLock {
		switch (change.kind) {
			case "createWorkspace":
				return { kind: "markerCreation", path: `${ReferentialHelpers.markers().workspace}/` };
		}
	}
}
