/**
 * Prompt Provider
 *
 * User interaction on the terminal: the only place reading stdin.
 *
 * Responsibilities:
 * - Tell whether the user can be prompted (interactive terminal).
 * - Ask a yes/no question, "no" by default.
 *
 * Design principles:
 * - The question text is given by the caller (i18n is resolved before).
 * - No decision logic: when to ask belongs to the caller.
 */
export interface PromptProvider {

	/**
	 * Returns whether stdin and stdout are both interactive terminals.
	 */
	isInteractive(): boolean;

	/**
	 * Asks a yes/no question. Only "y" / "yes" (any case) confirm:
	 * an empty or any other answer is a refusal.
	 */
	confirm(question: string): Promise<boolean>;
}
