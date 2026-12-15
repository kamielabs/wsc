import type { WSCRunDraft, WSCRunState } from "@types";

/**
 * Narrows a run draft to one state: reaching it means its facts exist.
 */
export const isRunAt = <S extends WSCRunState>(draft: WSCRunDraft, state: S): draft is Extract<WSCRunDraft, { phase: S }> =>
	draft.phase === state;
