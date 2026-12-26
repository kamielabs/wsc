import { ObserveEngineContext } from "@contexts";
import { WSCObserveReporter, WSCObserved, WSCRunResult } from "@types";

/**
 * Chains the phases of the "observe" path (ws check): the same phases as
 * reconcile up to the plan, never gate nor apply, so it never writes.
 * It decides nothing: RunManager checks every transition.
 *
 * referential → activation → state → wanted → plan
 */
export class ObserveEngine {
	private constructor(
		private readonly _ctx: ObserveEngineContext
	) { }

	public static create(ctx: ObserveEngineContext): ObserveEngine {
		return new ObserveEngine(ctx);
	}

	public static createTest(ctx: ObserveEngineContext): ObserveEngine {
		return new ObserveEngine(ctx);
	}

	public async run(observed: WSCObserved, reporter: WSCObserveReporter): Promise<WSCRunResult> {
		const { run } = this._ctx.managers;

		await run.start({ path: "observe", observed, reporter });

		if (await run.setReferential() === "stop") return run.result();
		if (await run.setActivation() === "stop") return run.result();
		if (await run.setState() === "stop") return run.result();
		if (await run.setWanted() === "stop") return run.result();
		await run.setPlan();

		return run.result();
	}
}
