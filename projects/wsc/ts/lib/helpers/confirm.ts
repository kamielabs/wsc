import type { ConfirmChangeResult, WSCAppType } from "@types";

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

	if (app.data.config.console.quiet || !app.prompt.isInteractive()) {
		return { ok: false, event: "confirmationRequired" };
	}

	return await app.prompt.confirm(question)
		? { ok: true, by: "user" }
		: { ok: false, event: "confirmationDeclined" };
};
