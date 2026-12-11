import type { ToolProvider } from "@providers/Tool";
import type { ToolName } from "@types";

/**
 * One provider per known tool.
 */
export type ToolProviders = { [T in ToolName]: ToolProvider & { readonly name: T } };
