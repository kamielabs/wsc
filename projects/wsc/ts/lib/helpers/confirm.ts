import type { ConfirmChangeResult, WSCAppType } from "@types";

/**
 * Whether WSC may ask the user anything (confirmation, values):
 * an interactive terminal, neither --yes (script mode) nor a quiet console.
 * When it may not, actions take their default values without asking.
 */
export const canPrompt = (app: WSCAppType): boolean =>
	!app.data.yes && !app.data.config.console.quiet && app.prompt.isInteractive();

/**
 * Decides and asks the confirmation of a change, before anything is written.
 *
 * - --yes: confirmed, nobody is asked.
 * - quiet console or no interactive terminal: nobody can be asked → required.
 * - otherwise: the question is asked ("no" by default).
 *
 * The caller throws the returned event on failure: nothing must be written.
 */
export const confirmChange = async (app: WSCAppType, question: string): Promise<ConfirmChangeResult> => {
	if (app.data.yes) {
		return { ok: true, by: "yes" };
	}

	if (!canPrompt(app)) {
		return { ok: false, event: "confirmationRequired" };
	}

	return await app.prompt.confirm(question)
		? { ok: true, by: "user" }
		: { ok: false, event: "confirmationDeclined" };
};
