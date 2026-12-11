import type { ExclusionListEntry, ExclusionReport, ExclusionSyncReport } from "@types";

/**
 * Exclusion files written for a new workspace.
 */
export type VCSExclusionsInitResult =
	| { ok: true; created: string[] }
	| { ok: false; event: "versionControlExclusionsUnsupported"; value: string };

/**
 * Required exclusions check of a workspace, one report per exclusion file.
 */
export type VCSExclusionsCheckResult =
	| { ok: true; reports: ExclusionReport[] }
	| { ok: false; event: "versionControlExclusionsUnsupported"; value: string };

/**
 * Effective exclusions of a workspace, with their state.
 */
export type VCSExclusionsListResult =
	| { ok: true; root: string; entries: ExclusionListEntry[] }
	| { ok: false; event: "versionControlExclusionsUnsupported"; value: string };

/**
 * Synchronization of the WSC blocks of the workspace exclusion files.
 * Nothing is written when one file has invalid markers.
 */
export type VCSExclusionsSyncResult =
	| { ok: true; root: string; reports: Extract<ExclusionSyncReport, { ok: true }>[] }
	| { ok: false; event: "versionControlExclusionsUnsupported"; value: string }
	| { ok: false; event: "exclusionsSyncInvalidMarkers"; value: string };

/**
 * Change of the workspace exclusions (`.ws/wsc.json`), values as typed by the user.
 *
 * - set: severity of a builtin (error|warning|off, the builtin one resets it)
 *   or of a custom exclusion (error|warning).
 * - add: new custom exclusion.
 * - remove: custom exclusion, or override of a builtin (back to its severity).
 */
export type VCSExclusionChange =
	| { kind: "set"; name: string; severity: string }
	| { kind: "add"; name: string; directory: boolean; severity: string }
	| { kind: "remove"; name: string };

export type VCSExclusionChangeDoneEvent =
	| "exclusionSetDone"
	| "exclusionResetDone"
	| "exclusionAddDone"
	| "exclusionRemoveDone";

export type VCSExclusionChangeErrorEvent =
	| "exclusionNotFound"
	| "exclusionAlreadyExists"
	| "exclusionIsBuiltin"
	| "exclusionBuiltinNotRemovable"
	| "exclusionCustomOff"
	| "exclusionInvalidName"
	| "exclusionInvalidSeverity"
	| "workspaceConfigInvalid";

/**
 * Exclusions change result: `.ws/wsc.json` is written only when ok.
 * Every event takes `{name}`, `{value}` (severity) and `{file}` placeholders.
 */
export type VCSExclusionChangeResult =
	| { ok: true; event: VCSExclusionChangeDoneEvent; name: string; value: string; file: string }
	| { ok: false; event: VCSExclusionChangeErrorEvent; name: string; value: string; file: string };
