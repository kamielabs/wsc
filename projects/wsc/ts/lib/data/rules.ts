/**
 * Severity of a rule: error guarantees and blocks, warning guarantees and
 * warns without blocking, off: WSC neither guarantees nor looks anymore.
 */
export const RuleSeverities = ["error", "warning", "off"] as const;

/**
 * Shape of a rule id, derived from a resource and optionally a field
 * or a key: "<resource>" or "<resource>#<field or key>".
 *
 * @example ".gitignore#node_modules/", "eslint.config.mjs#ignores", "tsup.config.ts"
 *
 * Only the shape is checked by the referential: whether a rule exists,
 * and its scope (workspace or project), is known from the providers.
 */
export const RuleIdPattern = /^[^\s#]+(#\S+)?$/;
