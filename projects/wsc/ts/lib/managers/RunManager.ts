import { RunManagerContext } from "@contexts";
import { RunPaths, RunPhaseTexts } from "@data";
import { deepFreeze, isRunAt } from "@helpers";
import {
	WSCReferential,
	WSCRunDraft,
	WSCRunPhase,
	WSCRun,
	WSCRunRequest,
	WSCRunResult,
	WSCRunState,
	WSCStep
} from "@types";

/**
 * Controls a run, like Core's RuntimeManager controls the runtime.
 *
 * - One method per phase (setReferential, setActivation … setApply). Its first line states
 *   its place: `this._enter("state", "referential")` = phase state, allowed
 *   only right after phase referential, and only on a path that has it
 *   (@data RunPaths). Then it calls the phase manager, adds what it produced
 *   to the run draft (frozen). The phase manager itself traces what it does and gives back.
 * - The draft has one case per state (WSCRunDraft): reaching a state means
 *   every earlier fact exists, there is nothing to re-check.
 * - Any other order ends the run (runInvalidTransition): the order is
 *   guaranteed here, not by the caller.
 * - A refusal, a dry run or an empty plan (reconcile path) ends the run
 *   with its result; the observe path ends after its plan (observed).
 *
 * Run scope: every start() creates a NEW run object (request: path, change,
 * reporter; draft); the previous one is dropped, never reset nor reused. That is what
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
	 * Starts a new run, at state "start": a new object, the previous run is dropped.
	 * The request says its path (reconcile, observe), change and reporter.
	 */
	public async start(request: WSCRunRequest): Promise<void> {
		await this._ctx.services.diagnostics.trace.enter("RunManager.start", { path: request.path });
		this._run = { request, draft: { phase: "start" } };
	}

	/**
	 * The current run (its draft, how it ended).
	 */
	public current(): WSCRun | undefined {
		return this._run;
	}

	/**
	 * How the run ended. A run that reached "apply" is applied; an observe
	 * run that reached "plan" (its last phase) is observed.
	 */
	public result(): WSCRunResult {
		const run = this._run;
		if (run === undefined) {
			return this._buildInvalidTransition("no run started");
		}
		if (run.ended !== undefined) {
			return run.ended;
		}
		if (isRunAt(run.draft, "apply")) {
			return { status: "applied", referential: run.draft.referential, ledger: run.draft.ledger };
		}
		if (run.request.path === "observe" && isRunAt(run.draft, "plan")) {
			return { status: "observed", referential: run.draft.referential, plan: run.draft.plan };
		}
		return this._buildInvalidTransition(`run not finished (state: ${run.draft.phase})`);
	}

	/* -------------------------------------------------------------------------- */
	/* Phases, in the order of RunPaths                                            */
	/* -------------------------------------------------------------------------- */

	/**
	 * Phase referential: the referential of the run, in memory.
	 * - reconcile: the change applied (createWorkspace: a new referential,
	 *   refused on an invalid name, or on a mistake in a WSC table),
	 * - observe: the referential already read for the target, as is.
	 */
	public async setReferential(): Promise<WSCStep> {
		const run = await this._enter("referential", "start");
		if (run === undefined) return "stop";

		let referential: WSCReferential;
		if (run.request.path === "observe") {
			referential = run.request.observed.referential;
			await this._ctx.services.diagnostics.debug({
				key: "runReferentialCurrent", values: { name: referential.workspace.config.name, file: referential.workspace.file }
			});
		} else {
			const { change } = run.request;
			const created = await this._ctx.managers.referential.newWorkspace(change.root);
			if (!created.ok) {
				return this._end(created.event === "referentialTableInvalid"
					? { status: "refused", phase: "referential", event: created.event, entry: created.entry, problem: created.problem }
					: { status: "refused", phase: "referential", event: created.event, value: created.value, problem: created.problem });
			}
			referential = created.referential;
			await this._ctx.services.diagnostics.debug({
				key: "runReferentialNew", values: { name: referential.workspace.config.name, root: referential.root }
			});
		}

		this._advance({ phase: "referential", referential });
		return "continue";
	}

	/**
	 * Phase activation: the active tables, and their directories and files for the next phases (pure, no disk).
	 */
	public async setActivation(): Promise<WSCStep> {
		const run = await this._enter("activation", "referential");
		if (run === undefined) return "stop";

		this._advance({
			...run.draft,
			phase: "activation",
			activation: await this._ctx.managers.activation.buildActivation(run.draft.referential)
		});
		return "continue";
	}

	/**
	 * Phase state: what the disk holds at the declared paths.
	 */
	public async setState(): Promise<WSCStep> {
		const run = await this._enter("state", "activation");
		if (run === undefined) return "stop";

		this._advance({
			...run.draft,
			phase: "state",
			state: await this._ctx.managers.state.read(run.draft.referential.root, run.draft.activation.entries)
		});
		return "continue";
	}

	/**
	 * Phase wanted: what the workspace must hold (pure).
	 */
	public async setWanted(): Promise<WSCStep> {
		const run = await this._enter("wanted", "state");
		if (run === undefined) return "stop";

		this._advance({
			...run.draft,
			phase: "wanted",
			wanted: await this._ctx.managers.wanted.buildWanted(run.draft.referential, run.draft.activation)
		});
		return "continue";
	}

	/**
	 * Phase plan: findings and ordered operations, or a refusal (pure).
	 * Reconcile path: an empty plan ends the run, nothing to confirm nor write.
	 */
	public async setPlan(): Promise<WSCStep> {
		const run = await this._enter("plan", "wanted");
		if (run === undefined) return "stop";

		const subject = run.request.path === "reconcile" ? run.request.change : run.request.observed;
		const ready = await this._ctx.managers.plan.buildPlan(subject, run.draft.referential.workspace.rules, run.draft.state, run.draft.wanted);
		if (!ready.ok) {
			return this._end({ status: "refused", phase: "plan", event: ready.event, path: ready.path });
		}

		const draft = this._advance({ ...run.draft, phase: "plan", plan: ready });
		await run.request.reporter.plan(draft);

		if (run.request.path === "reconcile" && draft.plan.operations.length === 0) {
			return this._end({ status: "applied", referential: draft.referential, ledger: { done: [], notAttempted: [] } });
		}
		return "continue";
	}

	/**
	 * Phase gate: dry run, confirmation, lock.
	 */
	public async setGate(): Promise<WSCStep> {
		const run = await this._enter("gate", "plan");
		if (run === undefined) return "stop";
		const { request } = run;
		if (request.path !== "reconcile") return this._end(this._buildInvalidTransition("gate needs a reconcile request"));

		const green = await this._ctx.managers.gate.gate(request.change, request.settings, request.reporter.question(run.draft.plan));
		if (!green.ok) {
			return this._end(green.reason === "dryRun"
				? { status: "dryRun", referential: run.draft.referential, plan: run.draft.plan }
				: { status: "refused", phase: "gate", event: green.event });
		}

		this._advance({ ...run.draft, phase: "gate", gate: green });
		return "continue";
	}

	/**
	 * Phase apply: the only phase that writes.
	 */
	public async setApply(): Promise<WSCStep> {
		const run = await this._enter("apply", "gate");
		if (run === undefined) return "stop";
		const { request } = run;
		if (request.path !== "reconcile") return this._end(this._buildInvalidTransition("apply needs a reconcile request"));

		const ledger = await this._ctx.managers.apply.apply(run.draft.referential.root, run.draft.plan.operations, request.reporter.operation);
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
	 * Opens the phase in debug: every phase of a run appears there, whatever it finds.
	 */
	private async _enter<S extends WSCRunState>(
		phase: WSCRunPhase,
		after: S
	): Promise<{ request: WSCRunRequest; draft: Extract<WSCRunDraft, { phase: S }> } | undefined> {
		const { diagnostics } = this._ctx.services;
		const run = this._run;
		if (run === undefined || run.ended !== undefined) {
			return undefined;
		}

		const path: readonly WSCRunPhase[] = RunPaths[run.request.path];
		if (!path.includes(phase)) {
			this._end(this._buildInvalidTransition(`${phase} is not a phase of path ${run.request.path}`));
			return undefined;
		}

		// First line of the phase, before any of its traces: it separates the phases
		await diagnostics.debug({
			key: RunPhaseTexts[phase],
			values: { position: String(path.indexOf(phase) + 1), total: String(path.length) }
		});
		await diagnostics.trace.enter("RunManager._enter", { phase, after });

		const draft = run.draft;
		if (!isRunAt(draft, after)) {
			this._end(this._buildInvalidTransition(`${phase} asked at state ${draft.phase}, it comes right after ${after}`));
			return undefined;
		}

		return { request: run.request, draft };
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

	private _end(result: WSCRunResult): WSCStep {
		if (this._run !== undefined && this._run.ended === undefined) {
			this._run = { ...this._run, ended: result };
		}
		return "stop";
	}

	private _buildInvalidTransition(detail: string): WSCRunResult {
		return { status: "refused", phase: "run", event: "runInvalidTransition", value: detail };
	}
}
