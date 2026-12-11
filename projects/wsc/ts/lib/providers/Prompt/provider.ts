/**
 * Prompt Provider
 *
 * User interaction on the terminal: the only place reading stdin.
 *
 * Responsibilities:
 * - Tell whether the user can be prompted (interactive terminal).
 * - Ask a yes/no question, "no" by default.
 * - Ask for a value, with a default or until one is given.
 * - Ask for one value of a closed list, until a listed one is given.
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

	/**
	 * Asks for a value. The answer is trimmed: an empty answer gives
	 * `defaultValue`, or asks again when there is none.
	 */
	ask(question: string, defaultValue?: string): Promise<string>;

	/**
	 * Asks for one of `choices`. The answer is trimmed: an empty answer
	 * gives `defaultValue`, any value outside `choices` asks again.
	 */
	choose<T extends string>(question: string, choices: readonly T[], defaultValue: T): Promise<T>;
}
