import type { DiagnosticsOutputs, TextRef } from "@types";

/**
 * What a manager may print: trace and debug, nothing else. info, warn, error
 * and the events belong to the hooks.
 *
 * - debug: every step WSC goes through, and its outcome.
 * - trace: the detail inside each step, the real path and the real data passed:
 *   - enter: one line when a method starts, with what it received,
 *   - action: one specific action of the method, only what no object says,
 *   - result: what the method gives back, whole, just before it returns.
 *
 * Objects are printed as they are. Sentences are texts (TextRef: @cli/init
 * 30-texts.ts), like everywhere in WSC.
 *
 * Created empty, plugged once by the globals hook (init), right after the
 * console: before that there is nothing to print on, a call prints nothing.
 * ConsoleManager and LoggerManager never receive it: they print the traces,
 * they would call themselves without end.
 */
export class DiagnosticsService {
	private _outputs: DiagnosticsOutputs | undefined;

	private constructor() { }

	public static create(): DiagnosticsService {
		return new DiagnosticsService();
	}

	/** Same as create(): a test calls init() with its own outputs, or prints nothing. */
	public static createTest(): DiagnosticsService {
		return new DiagnosticsService();
	}

	/** Plugs the Core outputs (tools.console.trace, tools.console.debug, tools.i18n.text). */
	public init(outputs: DiagnosticsOutputs): void {
		this._outputs = outputs;
	}

	public readonly trace = {
		/** "→ StateManager.read", then what the method received (nothing when it receives nothing new). */
		enter: async (method: string, input?: object): Promise<void> => {
			await this._outputs?.trace(`→ ${method}`);
			if (input !== undefined) await this._outputs?.trace(input);
		},

		/** One specific action of the current method. */
		action: async (text: TextRef): Promise<void> => {
			await this._outputs?.trace(`  · ${this._outputs.text(text)}`);
		},

		/** "← StateManager.read", then the whole output. Gives the output back: `return trace.result(method, output)`. */
		result: async <Output>(method: string, output: Output): Promise<Output> => {
			await this._outputs?.trace(`← ${method}`);
			await this._outputs?.trace(output);
			return output;
		}
	};

	/** One step WSC goes through, or its outcome. */
	public async debug(text: TextRef): Promise<void> {
		await this._outputs?.debug(this._outputs.text(text));
	}
}
