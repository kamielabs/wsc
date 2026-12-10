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
		const readline = createInterface({ input: stdin, output: stdout });

		try {
			const answer = await readline.question(`${question} `);
			return ["y", "yes"].includes(answer.trim().toLowerCase());
		} finally {
			readline.close();
		}
	}
}
