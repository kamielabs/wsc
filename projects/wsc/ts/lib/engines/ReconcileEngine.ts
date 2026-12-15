import { ReconcileEngineContext } from "@contexts";
import { WSCReconcileRequest, WSCReconcileResult, WSCRunReporter } from "@types";

/**
 * Chains the phases of the "reconcile" path, like Core's StandardEngine
 * chains the runtime phases. It decides nothing: RunManager checks every
 * transition and ends the run on a refusal, a dry run or an empty plan.
 *
 * referential → state → wanted → plan → gate → apply
 */
export class ReconcileEngine {
	private constructor(
		private readonly _ctx: ReconcileEngineContext
	) { }

	public static create(ctx: ReconcileEngineContext): ReconcileEngine {
		return new ReconcileEngine(ctx);
	}

	public static createTest(ctx: ReconcileEngineContext): ReconcileEngine {
		return new ReconcileEngine(ctx);
	}

	public async run(request: WSCReconcileRequest, reporter: WSCRunReporter): Promise<WSCReconcileResult> {
		const { run } = this._ctx.managers;

		run.start("reconcile", request, reporter);

		if (await run.setReferential() === "stop") return run.result();
		if (await run.setState() === "stop") return run.result();
		if (await run.setWanted() === "stop") return run.result();
		if (await run.setPlan() === "stop") return run.result();
		if (await run.setGate() === "stop") return run.result();
		await run.setApply();

		return run.result();
	}
}
