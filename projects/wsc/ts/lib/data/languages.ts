import type { Ecosystem, Language } from "@types";

/**
 * Ecosystems WSC knows.
 *
 * An ecosystem is the execution and dependency environment of a project:
 * it sets the runtime and the package manager (one for the life of the
 * workspace) and carries its languages. The "-system" suffix always tells
 * an ecosystem apart from a provider (node, bun) or a language (rust).
 */
export const Ecosystems = ["node-system"] as const;

/**
 * Languages WSC knows, each belonging to exactly one ecosystem.
 * A language is listed only once WSC can handle it.
 */
export const Languages = ["js", "ts"] as const;

/**
 * Ecosystem of each language: a project declares both, and its language
 * must belong to its ecosystem (referential invariant).
 */
export const LanguageEcosystems = {
	js: "node-system",
	ts: "node-system"
} as const satisfies Record<Language, Ecosystem>;
