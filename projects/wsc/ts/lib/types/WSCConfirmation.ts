/**
 * Confirmation of a change (C2).
 *
 * - ok, by "yes": confirmed by the --yes global (script mode), nobody asked.
 * - ok, by "user": the user answered yes.
 * - confirmationRequired: nobody can be asked (quiet console or no
 *   interactive terminal) and --yes was not given.
 * - confirmationDeclined: the user answered no.
 * - consoleNotInitialized: asked before the globals hook initialized the console.
 */
export type ConfirmChangeResult =
	| { ok: true; by: "yes" | "user" }
	| { ok: false; event: "confirmationRequired" | "confirmationDeclined" | "consoleNotInitialized" };
