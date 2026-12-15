import { RunManagerContext } from "@contexts";
import { RunPaths } from "@data";
import { deepFreeze, isRunAt } from "@helpers";
import {
	WSCReconcileRequest,
	WSCReconcileResult,
	WSCRunDraft,
	WSCRunPath,
	WSCRunPhase,
	WSCRun,
	WSCRunReporter,
	WSCRunState,
	WSCStep
} from "@types";

/**
 * Controls a run, like Core's RuntimeManager controls the runtime.
 *
 * - One method per phase (setReferential … setApply). Its first line states
 *   its place: `this._enter("state", "referential")` = phase state, allowed
 *   only right after phase referential, and only on a path that has it
 *   (@data RunPaths). Then it calls the phase manager, adds what it produced
 *   to the run draft (frozen) and reports it.
 * - The draft has one case per state (WSCRunDraft): reaching a state means
 *   every earlier fact exists, there is nothing to re-check.
 * - Any other order ends the run (runInvalidTransition): the order is
 *   guaranteed here, not by the caller.
 * - A refusal, a dry run or an empty plan ends the run with its result.
 *
 * Run scope: every start() creates a NEW run object (path, request, reporter,
 * draft); the previous one is dropped, never reset nor reused. That is what
 * allows several runs in one process (unlike Core, resolved once).
 *
 * It does NOT chain the phases: an engine (ts/lib/engines) does, like Core's
 * StandardEngine. No business logic here either: every rule lives in the
 * phase managers.
 */
export class RunManager {
	private _run: WSCRun | undefined;

	private constructor(
		private readonly _ctx: RunManagerContext
	) { }

	public static create(ctx: RunManagerContext): RunManager {
		return new RunManager(ctx);
	}

	public static createTest(ctx: RunManagerContext): RunManager {
		return new RunManager(ctx);
	}

	/* -------------------------------------------------------------------------- */
	/* Run control                                                                 */
	/* -------------------------------------------------------------------------- */

	/**
	 * Starts a new run on a path, at state "start": a new object, the previous
	 * run is dropped.
	 */
	public start(path: WSCRunPath, request: WSCReconcileRequest, reporter: WSCRunReporter): void {
		this._run = { path, request, reporter, draft: { phase: "start" } };
	}

	/**
	 * The current run (its draft, how it ended).
	 */
	public current(): WSCRun | undefined {
		return this._run;
	}

	/**
	 * How the run ended. A run that reached "apply" is applied.
	 */
	public result(): WSCReconcileResult {
		const run = this._run;
		if (run === undefined) {
			return this._invalid("no run started");
		}
		if (run.ended !== undefined) {
			return run.ended;
		}
		if (isRunAt(run.draft, "apply")) {
			return { status: "applied", referential: run.draft.referential, ledger: run.draft.ledger };
		}
		return this._invalid(`run not finished (state: ${run.draft.phase})`);
	}

	/* -------------------------------------------------------------------------- */
	/* Phases, in the order of RunPaths                                            */
	/* -------------------------------------------------------------------------- */

	/**
	 * Phase referential: the change applied to the referential, in memory,
	 * and its activation (who is active, what it declares).
	 */
	public async setReferential(): Promise<WSCStep> {
		const run = this._enter("referential", "start");
		if (run === undefined) return "stop";

		const { change } = run.request;
		const created = this._ctx.managers.referential.newWorkspace(change.root, change.name);
		if (!created.ok) {
			return this._end({ status: "refused", phase: "referential", event: created.event, value: created.value });
		}

		const draft = this._advance({
			phase: "referential",
			referential: created.referential,
			activation: this._ctx.services.activation.activation(created.referential)
		});
		await run.reporter.referential(draft.referential, draft.activation);
		return "continue";
	}

	/**
	 * Phase state: what the disk holds at the declared paths.
	 */
	public async setState(): Promise<WSCStep> {
		const run = this._enter("state", "referential");
		if (run === undefined) return "stop";

		const draft = this._advance({
			...run.draft,
			phase: "state",
			state: this._ctx.managers.state.read(
				run.draft.referential.root,
				run.draft.activation.resources.map((resource) => resource.path)
			)
		});
		await run.reporter.state(draft.state);
		return "continue";
	}

	/**
	 * Phase wanted: what the workspace must hold (pure).
	 */
	public async setWanted(): Promise<WSCStep> {
		const run = this._enter("wanted", "state");
		if (run === undefined) return "stop";

		const draft = this._advance({
			...run.draft,
			phase: "wanted",
			wanted: this._ctx.managers.wanted.wanted(run.draft.referential, run.draft.activation, run.draft.state)
		});
		await run.reporter.wanted(draft.wanted);
		return "continue";
	}

	/**
	 * Phase plan: ordered operations, or a refusal (pure).
	 * An empty plan ends the run: nothing to confirm, nothing to write.
	 */
	public async setPlan(): Promise<WSCStep> {
		const run = this._enter("plan", "wanted");
		if (run === undefined) return "stop";

		const ready = this._ctx.managers.plan.plan(run.request.change, run.draft.state, run.draft.wanted);
		if (!ready.ok) {
			return this._end({ status: "refused", phase: "plan", event: ready.event, path: ready.path });
		}

		const draft = this._advance({ ...run.draft, phase: "plan", plan: ready });
		await run.reporter.plan(draft.plan);

		if (draft.plan.operations.length === 0) {
			return this._end({ status: "applied", referential: draft.referential, ledger: { done: [], notAttempted: [] } });
		}
		return "continue";
	}

	/**
	 * Phase gate: dry run, confirmation, lock.
	 */
	public async setGate(): Promise<WSCStep> {
		const run = this._enter("gate", "plan");
		if (run === undefined) return "stop";

		const green = await this._ctx.managers.gate.gate(run.request.change, run.request.settings, run.reporter.question(run.draft.plan));
		if (!green.ok) {
			return this._end(green.reason === "dryRun"
				? { status: "dryRun", referential: run.draft.referential, plan: run.draft.plan }
				: { status: "refused", phase: "gate", event: green.event });
		}

		const draft = this._advance({ ...run.draft, phase: "gate", gate: green });
		await run.reporter.gate(draft.gate);
		return "continue";
	}

	/**
	 * Phase apply: the only phase that writes.
	 */
	public async setApply(): Promise<WSCStep> {
		const run = this._enter("apply", "gate");
		if (run === undefined) return "stop";

		const ledger = await this._ctx.managers.apply.apply(run.draft.referential.root, run.draft.plan.operations, run.reporter.operation);
		this._advance({ ...run.draft, phase: "apply", ledger });
		return "continue";
	}

	/* -------------------------------------------------------------------------- */
	/* Transitions                                                                 */
	/* -------------------------------------------------------------------------- */

	/**
	 * Enters `phase`, allowed only when the run is at state `after`, not ended,
	 * and `phase` belongs to its path. Otherwise the run ends (runInvalidTransition).
	 * The returned draft is the one of state `after`: its facts exist.
	 */
	private _enter<S extends WSCRunState>(
		phase: WSCRunPhase,
		after: S
	): { request: WSCReconcileRequest; reporter: WSCRunReporter; draft: Extract<WSCRunDraft, { phase: S }> } | undefined {
		const run = this._run;
		if (run === undefined || run.ended !== undefined) {
			return undefined;
		}

		const path: readonly WSCRunPhase[] = RunPaths[run.path];
		if (!path.includes(phase)) {
			this._end(this._invalid(`${phase} is not a phase of path ${run.path}`));
			return undefined;
		}

		const draft = run.draft;
		if (!isRunAt(draft, after)) {
			this._end(this._invalid(`${phase} asked at state ${draft.phase}, it comes right after ${after}`));
			return undefined;
		}

		return { request: run.request, reporter: run.reporter, draft };
	}

	/**
	 * Moves the run to its next state; the new draft is frozen.
	 */
	private _advance<D extends WSCRunDraft>(draft: D): D {
		const frozen = deepFreeze(draft);
		if (this._run !== undefined) {
			this._run = { ...this._run, draft: frozen };
		}
		return frozen;
	}

	private _end(result: WSCReconcileResult): WSCStep {
		if (this._run !== undefined && this._run.ended === undefined) {
			this._run = { ...this._run, ended: result };
		}
		return "stop";
	}

	private _invalid(detail: string): WSCReconcileResult {
		return { status: "refused", phase: "run", event: "runInvalidTransition", value: detail };
	}
}
