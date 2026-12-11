import type { ToolProvider } from "@providers/Tool";

/**
 * ESLint (capability lint). Its configuration stays its own standard
 * file (eslint.config.mjs): the script is the plain `eslint` command.
 */
export class EslintProvider implements ToolProvider {
	public readonly name = "eslint";

	private constructor() { }

	public static create() {
		return new EslintProvider();
	}

	public static createTest() {
		return new EslintProvider();
	}

	public scriptCommand(): string {
		return "eslint";
	}
}
