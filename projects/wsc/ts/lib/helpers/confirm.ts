import type { ConfirmChangeResult, WSCAppType } from "@types";

/**
 * Whether WSC may ask the user anything (confirmation, values):
 * an interactive terminal, neither --yes (script mode) nor a quiet console.
 * When it may not, actions take their default values without asking.
 * consoleNotInitialized: the console settings are read before the globals hook ran.
 */
export const canPrompt = (app: WSCAppType): { ok: true; canPrompt: boolean } | { ok: false; event: "consoleNotInitialized" } => {
	const console = app.console.getSettings();
	if (!console.ok) return console;
	return { ok: true, canPrompt: !app.data.yes && !console.settings.quiet && app.prompt.isInteractive() };
};

/**
 * Decides and asks the confirmation of a change, before anything is written.
 *
 * - --yes: confirmed, nobody is asked.
 * - quiet console or no interactive terminal: nobody can be asked → required.
 * - console not initialized yet (called before the globals hook): its event.
 * - otherwise: the question is asked ("no" by default).
 *
 * The caller throws the returned event on failure: nothing must be written.
 */
export const confirmChange = async (app: WSCAppType, question: string): Promise<ConfirmChangeResult> => {
	if (app.data.yes) {
		return { ok: true, by: "yes" };
	}

	const prompt = canPrompt(app);
	if (!prompt.ok) {
		return prompt;
	}
	if (!prompt.canPrompt) {
		return { ok: false, event: "confirmationRequired" };
	}

	return await app.prompt.confirm(question)
		? { ok: true, by: "user" }
		: { ok: false, event: "confirmationDeclined" };
};
