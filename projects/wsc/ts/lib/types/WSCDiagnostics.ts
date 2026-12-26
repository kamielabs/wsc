import type { TextRef } from "@types";

/**
 * Where DiagnosticsService prints, given by the globals hook:
 * - trace, debug: tools.console.trace and tools.console.debug (levels, channels and log stay Core's),
 * - text: renders a text of WSC_TEXTS (tools.i18n.text).
 */
export type DiagnosticsOutputs = {
	trace(value: unknown): Promise<void>;
	debug(value: unknown): Promise<void>;
	text(text: TextRef): string;
};
