import type { Nature, WSCReferential } from "@types";

/* -------------------------------------------------------------------------- */
/* Change of the referential: what a writing command asks                      */
/* -------------------------------------------------------------------------- */

/**
 * The change a writing command makes to the referential, before the
 * reconciliation. Closed set: one kind per writing command family.
 *
 * - createWorkspace (ws init): a new, empty referential in `root`;
 *   name = directory name when not given; `enclosing` is the workspace or
 *   project the root already belongs to, if any (from the target).
 */
export type WSCReferentialChange =
	| { kind: "createWorkspace"; root: string; name?: string | undefined; enclosing?: string | undefined };

/* -------------------------------------------------------------------------- */
/* Declarations and wanted state                                                */
/* -------------------------------------------------------------------------- */

/**
 * Where the content of a declared file comes from (closed set).
 * - workspaceConfig: .ws/wsc.json, serialized from the referential.
 */
export type WSCContentSource = "workspaceConfig";

/**
 * A resource declared by the WSC base (@data BaseResources).
 * Path relative to the workspace root, "/" separated, directories end with "/".
 */
export type WSCBaseResource =
	| { path: string; kind: "directory"; nature: Nature }
	| { path: string; kind: "file"; nature: Nature; content: WSCContentSource };

/**
 * Who declares a resource: only the WSC base for now, providers later.
 */
export type WSCDeclarer = "base";

/**
 * A resource of the wanted state, with its exact content for a file.
 */
export type WSCWantedResource =
	| { path: string; kind: "directory"; nature: Nature; declarer: WSCDeclarer }
	| { path: string; kind: "file"; nature: Nature; declarer: WSCDeclarer; content: string };

/**
 * Activation: who is active for this referential, and what it declares.
 * A pure function of the referential (ActivationService), computed once
 * per run, read by the state phase (what to probe) and the wanted phase
 * (what to build).
 */
export type WSCActivation = {
	/** Active declarers: the WSC base always; providers later. */
	declarers: WSCDeclarer[];
	/** Every resource the active declarers declare. */
	resources: WSCBaseResource[];
};

/**
 * Wanted state: computed from the referential and the real state, never
 * touching the machine (pure).
 */
export type WSCWanted = {
	root: string;
	resources: WSCWantedResource[];
};

/* -------------------------------------------------------------------------- */
/* Real state                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * What the disk holds at a probed path.
 */
export type WSCRealResource =
	| { path: string; found: false }
	| { path: string; found: true; kind: "directory" }
	| { path: string; found: true; kind: "file"; content: string }
	| { path: string; found: true; kind: "other" };

/**
 * Real state of the workspace root, read once (phase state).
 */
export type WSCState = {
	root: string;
	/** Entry names directly inside the root (an empty list = empty directory). */
	rootEntries: string[];
	/** Probed resources, in the order they were declared. */
	resources: WSCRealResource[];
};

/* -------------------------------------------------------------------------- */
/* Plan                                                                         */
/* -------------------------------------------------------------------------- */

/**
 * One step of a plan. Closed set, one applier each.
 * by "wsc": WSC writes itself, there is no native command for it.
 *
 * - createDirectory: exclusive (fails if it already exists), parent must exist.
 * - writeFile: whole content; change says whether the file is created or updated.
 */
export type WSCOperation =
	| { kind: "createDirectory"; path: string; by: "wsc" }
	| { kind: "writeFile"; path: string; content: string; change: "create" | "update"; by: "wsc" };

/**
 * Core event keys a plan can be refused with.
 */
export type WSCPlanRefusalEvent =
	| "workspaceInitAlreadyManaged"
	| "workspaceInitNotEmpty"
	| "workspaceInitForbiddenPath"
	| "workspaceInitOutsideHome"
	| "planResourceConflict"
	| "planOrderImpossible";

/**
 * Plan: the ordered operations that make the real state the wanted one,
 * or a refusal (nothing is written then).
 */
export type WSCPlan =
	| { ok: true; root: string; operations: WSCOperation[] }
	| { ok: false; event: WSCPlanRefusalEvent; path: string };

/* -------------------------------------------------------------------------- */
/* Gate                                                                         */
/* -------------------------------------------------------------------------- */

/**
 * How the workspace is locked during apply.
 * - markerCreation: the workspace does not exist yet; the exclusive creation
 *   of .ws/ (first operation) is the lock: a concurrent init fails on it.
 */
export type WSCLock = { kind: "markerCreation"; path: string };

/**
 * What the run settings allow at the gate.
 */
export type WSCGateSettings = {
	/** -n/--dry-run: show the plan, write nothing. */
	dryRun: boolean;
	/** -y/--yes: confirmed without asking. */
	yes: boolean;
	/** Quiet console: nobody can be asked. */
	quiet: boolean;
};

/**
 * Gate decision.
 */
export type WSCGateResult =
	| { ok: true; by: "yes" | "user"; lock: WSCLock }
	| { ok: false; reason: "dryRun" }
	| { ok: false; reason: "refused"; event: "confirmationRequired" | "confirmationDeclined" };

/* -------------------------------------------------------------------------- */
/* Apply                                                                        */
/* -------------------------------------------------------------------------- */

export type WSCOperationResult =
	| { operation: WSCOperation; ok: true }
	| { operation: WSCOperation; ok: false; detail: string };

/**
 * Ledger of an apply: stops at the first failure, no rollback, no retry
 * (the next run converges: its plan only holds what is left).
 */
export type WSCLedger = {
	done: WSCOperation[];
	failed?: { operation: WSCOperation; detail: string } | undefined;
	notAttempted: WSCOperation[];
};

/* -------------------------------------------------------------------------- */
/* Run                                                                          */
/* -------------------------------------------------------------------------- */

/**
 * The phases of a run (report is the hook's job, not a phase of the run).
 */
export type WSCRunPhase = "referential" | "state" | "wanted" | "plan" | "gate" | "apply";

/**
 * The run paths (@data RunPaths gives their phases, in order).
 */
export type WSCRunPath = "reconcile" | "observe";

type WSCPlanReady = Extract<WSCPlan, { ok: true }>;
type WSCGateGreen = Extract<WSCGateResult, { ok: true }>;

/**
 * The run draft: where the run is, and everything the phases done so far
 * produced (frozen). The referential phase also freezes the activation
 * (who is active, what it declares), derived from the referential. One case per state, like Core's runtime states:
 * reaching a state means every earlier fact exists, by its type.
 *
 * start → referential → state → wanted → plan → gate → apply
 */
export type WSCRunDraft =
	| { phase: "start" }
	| { phase: "referential"; referential: WSCReferential; activation: WSCActivation }
	| { phase: "state"; referential: WSCReferential; activation: WSCActivation; state: WSCState }
	| { phase: "wanted"; referential: WSCReferential; activation: WSCActivation; state: WSCState; wanted: WSCWanted }
	| { phase: "plan"; referential: WSCReferential; activation: WSCActivation; state: WSCState; wanted: WSCWanted; plan: WSCPlanReady }
	| { phase: "gate"; referential: WSCReferential; activation: WSCActivation; state: WSCState; wanted: WSCWanted; plan: WSCPlanReady; gate: WSCGateGreen }
	| { phase: "apply"; referential: WSCReferential; activation: WSCActivation; state: WSCState; wanted: WSCWanted; plan: WSCPlanReady; gate: WSCGateGreen; ledger: WSCLedger };

/**
 * The states of a run: "start", then one per phase done.
 */
export type WSCRunState = WSCRunDraft["phase"];

/**
 * One run: a new object for every execution of a command (run scope),
 * never reset nor reused: its path, its request, its reporter, its draft,
 * and how it ended, once it did (refusal, dry run, nothing to do, applied).
 */
export type WSCRun = {
	path: WSCRunPath;
	request: WSCReconcileRequest;
	reporter: WSCRunReporter;
	draft: WSCRunDraft;
	ended?: WSCReconcileResult | undefined;
};

/**
 * What a phase method of RunManager answers: go on with the next phase,
 * or stop (the run has ended: see its result).
 */
export type WSCStep = "continue" | "stop";

/**
 * A reconciliation request: the referential change, and the gate settings.
 */
export type WSCReconcileRequest = {
	change: WSCReferentialChange;
	settings: WSCGateSettings;
};

/**
 * What the run reports while it goes, phase by phase. Implemented by the
 * hook (console, i18n): managers never write text themselves.
 */
export type WSCRunReporter = {
	referential(referential: WSCReferential, activation: WSCActivation): Promise<void>;
	state(state: WSCState): Promise<void>;
	wanted(wanted: WSCWanted): Promise<void>;
	/** Shows the plan, before the gate asks anything. */
	plan(plan: Extract<WSCPlan, { ok: true }>): Promise<void>;
	/** The confirmation question for this plan. */
	question(plan: Extract<WSCPlan, { ok: true }>): string;
	gate(gate: Extract<WSCGateResult, { ok: true }>): Promise<void>;
	operation(result: WSCOperationResult): Promise<void>;
};

/**
 * Result of a reconciliation, phase that stopped it included.
 */
export type WSCReconcileResult =
	| { status: "refused"; phase: "run"; event: "runInvalidTransition"; value: string }
	| { status: "refused"; phase: "referential"; event: "workspaceInitInvalidName"; value: string }
	| { status: "refused"; phase: "plan"; event: WSCPlanRefusalEvent; path: string }
	| { status: "refused"; phase: "gate"; event: "confirmationRequired" | "confirmationDeclined" }
	| { status: "dryRun"; referential: WSCReferential; plan: Extract<WSCPlan, { ok: true }> }
	| { status: "applied"; referential: WSCReferential; ledger: WSCLedger };
