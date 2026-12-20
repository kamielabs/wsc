import type { WSC_TEXTS } from "@cli/init";

/**
 * WSC standalone texts declaration (CLI.init texts).
 */
export type WSCTexts = typeof WSC_TEXTS;

/**
 * Key of a WSC standalone text, resolved with tools.i18n.text().
 */
export type WSCTextKey = keyof WSCTexts;

/**
 * A text to render later with tools.i18n.text(key, { values }):
 * lets helpers and managers describe a message without the Core tools.
 */
export type TextRef = { key: WSCTextKey; values: Record<string, string> };
