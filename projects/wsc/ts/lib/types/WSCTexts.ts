import type { WSC_TEXTS } from "@data";

/**
 * WSC standalone texts declaration (CLI.init texts).
 */
export type WSCTexts = typeof WSC_TEXTS;

/**
 * Key of a WSC standalone text, resolved with tools.i18n.text().
 */
export type WSCTextKey = keyof WSCTexts;
