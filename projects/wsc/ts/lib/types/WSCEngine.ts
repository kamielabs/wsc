import type { Referentials } from "@data";
import type {
	Nature,
	ReferentialCheckKind,
	ReferentialPathEntry,
	ReferentialProblem,
	ReferentialSpecs,
	ReferentialTableFailure,
	RuleSeverity,
	WhenAbsent,
	WSCReferential
} from "@types";

/* -------------------------------------------------------------------------- */
/* Change of the referential: what a writing command asks                      */
/* -------------------------------------------------------------------------- */

/**
 * The change a writing command makes to the referential, before the
 * reconciliation. Closed set: one kind per writing command family.
 *
 * - createWorkspace (ws init): a new, empty referential in `root`, named
 *   after its directory (entry workspaceConfig#name: equalsDirName); `enclosing`
 *   is the workspace or project the root already belongs to, if any (from the target).
 */
export type WSCReferentialChange =
	| { kind: "createWorkspace"; root: string; enclosing?: string | undefined };

/**
 * What an observing command looks at: no change, a referential already read.
 * Closed set, one kind per observing command family.
 *
 * - currentWorkspace (ws check): the referential read once for the target
 *   (process scope), used as is.
 */
export type WSCObserved =
	| { kind: "currentWorkspace"; referential: WSCReferential };

/* -------------------------------------------------------------------------- */
/* Declarations and wanted state                                                */
/* -------------------------------------------------------------------------- */

/**
 * Who declares an entry: the name of its table in @data Referentials. Only the
 * WSC base for now, providers (ts, lint...) later, each with its own table.
 */
export type WSCDeclarer = keyof typeof Referentials;

/**
 * An entry of an active table that the state and plan phases compare to the
 * disk: a directory or a file of the workspace scope.
 *
 * Two paths, two bases:
 * - entry.path: from the base of its scope (".pj/project.json"),
 * - pathFromWorkspace: from the workspace root ("projects/app/.pj/project.json"),
 *   "/" separated, a directory ends with "/". The same as entry.path for the scope workspace.
 */
export type WSCActiveEntry = {
	entry: ReferentialPathEntry;
	pathFromWorkspace: string;
};

/**
 * The content a wanted file must have:
 * - wsc: what WSC writes (`text`), and how a file on disk is compared to it.
 *   format "json": by meaning: the file is parsed and compared value by value
 *   with `value` (layout, indentation and key order ignored: the dev's formatting
 *   is never a gap). An unreadable JSON file differs.
 * - dev: whatever the dev wrote (never compared).
 */
export type WSCWantedContent =
	| { owner: "wsc"; format: "json"; text: string; value: unknown }
	| { owner: "dev" };

/**
 * A resource of the wanted state: one active entry, with the content a file must have.
 * rule: the entry name (the rule id of its findings); check: the checks of the entry, each with its severity.
 */
export type WSCWantedResource =
	| { path: string; kind: "directory"; rule: string; nature: Nature; whenAbsent: WhenAbsent; check: ReferentialSpecs["check"]; declarer: WSCDeclarer }
	| { path: string; kind: "file"; rule: string; nature: Nature; whenAbsent: WhenAbsent; check: ReferentialSpecs["check"]; declarer: WSCDeclarer; content: WSCWantedContent };

/**
 * Activation: which tables are active for this referential, and which of
 * their directories and files the next phases look for on disk. Produced by the phase activation
 * (ActivationManager, pure), read by the state phase (what to read) and
 * the wanted phase (what to build).
 */
export type WSCActivation = {
	/** Active declarers: the WSC base always; providers later. */
	declarers: WSCDeclarer[];
	/** The dir and file entries of the workspace scope of the active tables, in table order. */
	entries: WSCActiveEntry[];
};

/**
 * Wanted state: computed from the referential and the real state, never
 * touching the machine (pure).
 */
export type WSCWanted = {
	root: string;
	resources: WSCWantedResource[];
	/**
	 * Not wanted resources: the project directories the referential knows, relative to
	 * the root ("projects/app/"). The plan does not list them as declared by nobody;
	 * what they hold is checked by the project entries (T2).
	 */
	knownProjectDirs: string[];
};

/* -------------------------------------------------------------------------- */
/* Real state                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * What the disk holds at the path of an active entry.
 * notDirectory: something else than a directory (a file) where the entry declares a directory: its content is not read.
 */
export type WSCRealResource =
	| { path: string; found: false }
	| { path: string; found: true; kind: "directory"; entries: string[] }
	| { path: string; found: true; kind: "file"; content: string }
	| { path: string; found: true; kind: "notDirectory" };

/**
 * Real state of the workspace root, read once (phase state).
 */
export type WSCState = {
	root: string;
	/** Entry names directly inside the root (an empty list = empty directory). */
	rootEntries: string[];
	/** What is at the path of each active entry, in the order of the entries. */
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
 * A gap between a wanted resource and the disk (closed set):
 * - missing: nothing on disk at this path, for a resource whose absence is a gap (whenAbsent "missing"),
 * - wrongKind: a file where a directory is wanted, or the other way round,
 * - contentDiffers: the file exists, with another content than WSC writes (content owned by wsc only;
 *   compared by meaning for JSON: a reformatted file is not a gap).
 */
export type WSCGap = "missing" | "wrongKind" | "contentDiffers";

/**
 * Where the severity of a finding comes from, said in words by the hook:
 * - referential: the severity of the check in the table,
 * - rules: overridden in a rules file (.ws/rules.json), for an overridable check only.
 */
export type WSCSeveritySource =
	| { from: "referential" }
	| { from: "rules"; file: string };

/**
 * A finding: one gap of one active entry, with its rule, the check that found it and the severity of that check.
 * Rule id = the entry name (e.g. "workspaceState.Dir"). A severity override in
 * .ws/rules.json names the rule, then the check.
 */
export type WSCFinding = {
	path: string;
	kind: "directory" | "file";
	nature: Nature;
	gap: WSCGap;
	rule: string;
	check: ReferentialCheckKind;
	severity: RuleSeverity;
	source: WSCSeveritySource;
};

/**
 * Core event keys a plan can be refused with.
 */
export type WSCPlanRefusalEvent =
	| "workspaceInitAlreadyManaged"
	| "workspaceInitNotEmpty"
	| "workspaceInitForbiddenPath"
	| "workspaceInitOutsideHome"
	| "planResourceConflict"
	| "planResourceNotRead"
	| "planOrderImpossible";

/**
 * Plan: the findings (every gap, with its severity), the ordered operations
 * that make the real state the wanted one, the absent resources that count
 * as empty (whenAbsent "empty": no finding, nothing created), and the entries seen inside
 * declared directories but declared by nobody (ignored: WSC only checks what
 * it declares). Or a refusal (nothing is written then).
 *
 * A finding whose severity is "off" gets no operation: WSC no longer guarantees it.
 */
export type WSCPlan =
	| { ok: true; root: string; findings: WSCFinding[]; operations: WSCOperation[]; absentEmpty: string[]; ignored: string[] }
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
export type WSCRunPhase = "referential" | "activation" | "state" | "wanted" | "plan" | "gate" | "apply";

/**
 * The run paths (@data RunPaths gives their phases, in order).
 */
export type WSCRunPath = "reconcile" | "observe";

type WSCPlanReady = Extract<WSCPlan, { ok: true }>;
type WSCGateGreen = Extract<WSCGateResult, { ok: true }>;

/**
 * The run draft: where the run is, and everything the phases done so far
 * produced (frozen). One case per state, like Core's runtime states:
 * reaching a state means every earlier fact exists, by its type.
 *
 * start → referential → activation → state → wanted → plan → gate → apply
 */
export type WSCRunDraft =
	| { phase: "start" }
	| { phase: "referential"; referential: WSCReferential }
	| { phase: "activation"; referential: WSCReferential; activation: WSCActivation }
	| { phase: "state"; referential: WSCReferential; activation: WSCActivation; state: WSCState }
	| { phase: "wanted"; referential: WSCReferential; activation: WSCActivation; state: WSCState; wanted: WSCWanted }
	| { phase: "plan"; referential: WSCReferential; activation: WSCActivation; state: WSCState; wanted: WSCWanted; plan: WSCPlanReady }
	| { phase: "gate"; referential: WSCReferential; activation: WSCActivation; state: WSCState; wanted: WSCWanted; plan: WSCPlanReady; gate: WSCGateGreen }
	| { phase: "apply"; referential: WSCReferential; activation: WSCActivation; state: WSCState; wanted: WSCWanted; plan: WSCPlanReady; gate: WSCGateGreen; ledger: WSCLedger };

/** The run once its plan is ready: the facts of every phase up to the plan. */
export type WSCRunPlanned = Extract<WSCRunDraft, { phase: "plan" }>;

/**
 * The states of a run: "start", then one per phase done.
 */
export type WSCRunState = WSCRunDraft["phase"];

/**
 * What starts a run, by path:
 * - reconcile: the referential change, the gate settings, its reporter,
 * - observe: what it looks at, its reporter.
 */
export type WSCRunRequest =
	| { path: "reconcile"; change: WSCReferentialChange; settings: WSCGateSettings; reporter: WSCReconcileReporter }
	| { path: "observe"; observed: WSCObserved; reporter: WSCObserveReporter };

/**
 * One run: a new object for every execution of a command (run scope),
 * never reset nor reused: its request (path, change, reporter), its draft,
 * and how it ended, once it did (refusal, dry run, nothing to do, applied, observed).
 */
export type WSCRun = {
	request: WSCRunRequest;
	draft: WSCRunDraft;
	ended?: WSCRunResult | undefined;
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
 * What a run reports while it goes, phase by phase. Implemented by the
 * hook (console, i18n): what the user sees. Trace and debug are not here: the
 * managers print them themselves (DiagnosticsService).
 */
export type WSCObserveReporter = {
	/** Shows the plan (findings for a check, operations for a write), with the facts it comes from. */
	plan(planned: WSCRunPlanned): Promise<void>;
};

/**
 * Reconcile path: the plan, then the gate question and each operation.
 */
export type WSCReconcileReporter = WSCObserveReporter & {
	/** The confirmation question for this plan. */
	question(plan: Extract<WSCPlan, { ok: true }>): string;
	operation(result: WSCOperationResult): Promise<void>;
};

/**
 * Result of a run, phase that stopped it included.
 * observed: the observe path went through its last phase (plan).
 */
export type WSCRunResult =
	| { status: "refused"; phase: "run"; event: "runInvalidTransition"; value: string }
	| { status: "refused"; phase: "referential"; event: "workspaceInitInvalidName"; value: string; problem: ReferentialProblem }
	| { status: "refused"; phase: "referential"; event: ReferentialTableFailure["event"]; entry: string; problem: ReferentialTableFailure["problem"] }
	| { status: "refused"; phase: "plan"; event: WSCPlanRefusalEvent; path: string }
	| { status: "refused"; phase: "gate"; event: "confirmationRequired" | "confirmationDeclined" }
	| { status: "dryRun"; referential: WSCReferential; plan: Extract<WSCPlan, { ok: true }> }
	| { status: "applied"; referential: WSCReferential; ledger: WSCLedger }
	| { status: "observed"; referential: WSCReferential; plan: Extract<WSCPlan, { ok: true }> };
