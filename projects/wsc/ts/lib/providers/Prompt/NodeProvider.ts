import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";

import type { PromptProvider } from "@providers/Prompt";

/**
 * Default Node.js implementation of PromptProvider (readline).
 */
export class PromptNodeProvider implements PromptProvider {
	private constructor() { }

	public static create() {
		return new PromptNodeProvider();
	}

	public static createTest() {
		return new PromptNodeProvider();
	}

	public isInteractive(): boolean {
		return stdin.isTTY === true && stdout.isTTY === true;
	}

	public async confirm(question: string): Promise<boolean> {
		const answer = await this._question(question);
		return ["y", "yes"].includes(answer.toLowerCase());
	}

	public async ask(question: string, defaultValue?: string): Promise<string> {
		for (; ;) {
			const answer = await this._question(question);
			if (answer !== "") return answer;
			if (defaultValue !== undefined) return defaultValue;
		}
	}

	public async choose<T extends string>(question: string, choices: readonly T[], defaultValue: T): Promise<T> {
		for (; ;) {
			const answer = await this._question(question);
			if (answer === "") return defaultValue;
			const chosen = choices.find((choice) => choice === answer);
			if (chosen !== undefined) return chosen;
		}
	}

	/**
	 * One question, one trimmed answer.
	 */
	private async _question(question: string): Promise<string> {
		const readline = createInterface({ input: stdin, output: stdout });

		try {
			return (await readline.question(`${question} `)).trim();
		} finally {
			readline.close();
		}
	}
}
