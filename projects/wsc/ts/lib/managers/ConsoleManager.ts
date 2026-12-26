import chalk from "chalk";
import { format } from "node:util";
import {
	CoreEventKind,
	CoreEventPhase,
	CoreLevel,
	OutputContent,
	OutputListenerHandler,
	RuntimeCoreEvent
} from "@kamie-oss/core";
import { ConsoleLevelStyle, ConsoleManagerState, ConsolePlainObject, ConsoleSettings, PrintableResult } from "@types";

/**
 * WSC console renderer.
 *
 * Registered as the runtime output listener of the Core "default" channel.
 * It never prints by itself: it renders an output to a string and lets
 * Core write it through the native console method matching the level.
 *
 * Level and scope filtering are delegated to Core listener options.
 * The quiet setting suppresses every output.
 *
 * Created empty: unusable until init(settings), called by the globals hook
 * with the resolved global options (like a Core brick before its phase).
 */
export class ConsoleManager {
	// ---------------------------------------------------------------------
	// 🧩 State: created empty, usable only once init(settings) ran
	// ---------------------------------------------------------------------
	private _state: ConsoleManagerState = { initialized: false };

	private constructor() { }

	public static create(): ConsoleManager {
		return new ConsoleManager();
	}

	/**
	 * Same as create(): a test calls init() with its own settings.
	 */
	public static createTest(): ConsoleManager {
		return new ConsoleManager();
	}

	/**
	 * Initializes the console with the settings resolved by the globals hook
	 * (the defaults live in the global options only, @data console.ts).
	 * Returns the output listener handler to register on the "default" channel:
	 * there is no handler before init, so nothing can print before it.
	 */
	public init(settings: ConsoleSettings): OutputListenerHandler {
		this._state = { initialized: true, settings };
		return (content: OutputContent): string | undefined => this._print(settings, content);
	}

	/**
	 * The settings given to init(). Before init: the event consoleNotInitialized,
	 * thrown by the caller (the console is created but not usable yet).
	 */
	public getSettings(): { ok: true; settings: ConsoleSettings } | { ok: false; event: "consoleNotInitialized" } {
		return this._state.initialized
			? { ok: true, settings: this._state.settings }
			: { ok: false, event: "consoleNotInitialized" };
	}

	// ---------------------------------------------------------------------
	// 🧩 Output listener
	// ---------------------------------------------------------------------
	/**
	 * Core output listener handler (returned by init).
	 *
	 * - Events are rendered with their optional prefix (time, level, phase).
	 * - Console outputs are rendered according to their value type,
	 *   with the optional time prefix on every line (unless prefix: false).
	 * - Returns undefined when quiet: nothing is printed.
	 */
	private _print(settings: ConsoleSettings, content: OutputContent): string | undefined {
		if (settings.quiet) {
			return undefined;
		}

		if ("kind" in content) {
			return this._renderEvent(settings, content);
		}

		// prefix: false (e.g. Core help and version): nothing prepended, neither icon nor time.
		if (!content.prefix) return this._renderValue(settings, content.content, content.level, false);

		const rendered = this._renderValue(settings, content.content, content.level, true);
		if (!settings.showTS) return rendered;

		// Every line of a multi-line value (table, properties, JSON) gets the same time.
		const time = `${this._colorize(settings, ConsoleManager._localTime(content.ts), chalk.gray)} `;
		return rendered.split("\n").map((line) => `${time}${line}`).join("\n");
	}

	// ---------------------------------------------------------------------
	// 🧩 Events rendering
	// ---------------------------------------------------------------------
	/**
	 * Format:
	 * [time] LEVEL PHASE name (label) [details]   (signal)
	 * [time] LEVEL PHASE message                  (message)
	 */
	private _renderEvent(settings: ConsoleSettings, event: RuntimeCoreEvent<string>): string {
		const prefix = this._formatEventPrefix(settings, event);
		let body: string;

		if (event.kind === CoreEventKind.signal) {
			body = event.name;
			if (event.label) body += ` (${event.label})`;
			if (event.details?.length) body += ` [${event.details.join(" ")}]`;
		} else {
			body = event.message;
		}

		return this._colorize(settings, `${prefix}${body}`, this._levelStyle(event.level).color);
	}

	private _formatEventPrefix(settings: ConsoleSettings, event: RuntimeCoreEvent<string>): string {
		const time = settings.showTS ? `${this._colorize(settings, ConsoleManager._localTime(event.ts), chalk.gray)} ` : "";
		const level = settings.showLevel ? `${this._pad(CoreLevel[event.level].toUpperCase(), 7)} ` : "";
		const phase = settings.showPhase ? `${this._pad(CoreEventPhase[event.phase].toUpperCase(), 10)} ` : "";

		return `${time}${level}${phase}`;
	}

	// ---------------------------------------------------------------------
	// 🧩 Console values rendering
	// ---------------------------------------------------------------------
	/**
	 * - Result envelope { success, data }: success → ✅, failure → error style.
	 * - Scalars: one line with the level icon.
	 * - Arrays and plain objects: neutral block, no icon.
	 * - Anything else: util.format().
	 */
	private _renderValue(settings: ConsoleSettings, value: unknown, level: CoreLevel, icon: boolean): string {
		if (this._isPrintableResult(value)) {
			if (value.success) {
				return this._renderWithStyle(settings, value.data, { icon: "✅", color: chalk.green }, icon);
			}
			return this._renderWithStyle(settings, value.data, this._levelStyle(CoreLevel.error), icon);
		}

		return this._renderWithStyle(settings, value, this._levelStyle(level), icon);
	}

	private _renderWithStyle(settings: ConsoleSettings, value: unknown, style: ConsoleLevelStyle, icon: boolean): string {
		if (
			typeof value === "string"
			|| typeof value === "number"
			|| typeof value === "boolean"
			|| typeof value === "bigint"
		) {
			return this._colorize(settings, icon ? `${style.icon} ${String(value)}` : String(value), style.color);
		}

		if (Array.isArray(value) || this._isPlainObject(value)) {
			return this._formatStructure(settings, value);
		}

		return this._colorize(settings, format(value), style.color);
	}

	/**
	 * Structured data rendering according to displayMode.
	 */
	private _formatStructure(settings: ConsoleSettings, value: unknown[] | ConsolePlainObject): string {
		if (settings.displayMode === "raw") {
			return this._stringify(value, 2);
		}

		if (Array.isArray(value)) {
			if (value.length === 0) {
				return this._colorize(settings, "(empty list)", chalk.gray);
			}
			if (value.every((item) => this._isPlainObject(item))) {
				return this._formatTable(settings, value);
			}
			return this._pretty(settings, value);
		}

		if (Object.keys(value).length === 0) {
			return this._colorize(settings, "(empty)", chalk.gray);
		}

		if (Object.values(value).every((entry) => !this._isStructure(entry))) {
			return this._formatProperties(settings, value);
		}

		return this._pretty(settings, value);
	}

	/**
	 * Flat object: aligned "key : value" lines.
	 */
	private _formatProperties(settings: ConsoleSettings, data: ConsolePlainObject): string {
		const entries = Object.entries(data);
		const width = Math.max(...entries.map(([key]) => key.length));

		return entries
			.map(([key, value]) => `${this._colorize(settings, key.padEnd(width), chalk.cyanBright)} : ${this._cell(value)}`)
			.join("\n");
	}

	/**
	 * Array of plain objects: header, separator and aligned rows.
	 * Columns are the union of keys, in order of first appearance.
	 */
	private _formatTable(settings: ConsoleSettings, rows: ConsolePlainObject[]): string {
		const headers = [...new Set(rows.flatMap((row) => Object.keys(row)))];
		const widths = headers.map((header) =>
			Math.max(header.length, ...rows.map((row) => this._cell(row[header]).length))
		);

		const headerLine = headers
			.map((header, index) => this._colorize(settings, header.padEnd(widths[index]!), chalk.cyanBright))
			.join("  ");

		const separator = this._colorize(
			settings,
			widths.map((width) => "─".repeat(width)).join("──"),
			chalk.gray
		);

		const lines = rows.map((row) =>
			headers.map((header, index) => this._cell(row[header]).padEnd(widths[index]!)).join("  ")
		);

		return [headerLine, separator, ...lines].join("\n");
	}

	/**
	 * Recursive human-readable rendering of nested structures.
	 *
	 * An object or a list stays on one line while the line fits in the setting maxWidth.
	 * Too long, it opens: one line per key or item, and the same rule applies to each of them.
	 * In an opened object below the first level, the simple values that follow each other share a line
	 * (the entries of a table stay a few lines each, whatever their number of columns).
	 * Each item of an opened list starts with "- ", an object or a list in it is aligned after it.
	 */
	private _pretty(settings: ConsoleSettings, value: unknown[] | ConsolePlainObject, indent = 0): string {
		const pad = " ".repeat(indent * 2);

		if (Array.isArray(value)) {
			return value
				.map((item) => {
					if (this._isStructure(item) && !this._fitsOnLine(settings, item, pad.length + 2)) {
						return `${pad}- ${this._pretty(settings, item, indent + 1).trimStart()}`;
					}
					return `${pad}- ${this._prettyInline(settings, item)}`;
				})
				.join("\n");
		}

		const lines: { text: string; length: number; open: boolean }[] = [];

		for (const [key, entry] of Object.entries(value)) {
			const formattedKey = this._colorize(settings, key, chalk.cyanBright);

			if (this._isStructure(entry)) {
				const text = this._fitsOnLine(settings, entry, pad.length + key.length + 2)
					? `${formattedKey}: ${this._prettyInline(settings, entry)}`
					: `${formattedKey}:\n${this._pretty(settings, entry, indent + 1)}`;
				lines.push({ text, length: 0, open: false });
				continue;
			}

			const text = `${formattedKey}: ${this._prettyInline(settings, entry)}`;
			const length = key.length + 2 + this._prettyInline({ ...settings, colorMode: false }, entry).length;
			const last = lines.at(-1);

			if (indent > 0 && last?.open && pad.length + last.length + 2 + length <= settings.maxWidth) {
				last.text += `, ${text}`;
				last.length += 2 + length;
			} else {
				lines.push({ text, length, open: true });
			}
		}

		return lines.map((line) => `${pad}${line.text}`).join("\n");
	}

	/** True when the value, written on one line after `used` characters, stays within maxWidth. */
	private _fitsOnLine(settings: ConsoleSettings, value: unknown[] | ConsolePlainObject, used: number): boolean {
		return used + this._prettyInline({ ...settings, colorMode: false }, value).length <= settings.maxWidth;
	}

	/** One line: { key: value, key: value }, [ item, item ], or the value itself. */
	private _prettyInline(settings: ConsoleSettings, value: unknown): string {
		if (Array.isArray(value)) {
			return value.length === 0
				? this._colorize(settings, "(empty list)", chalk.gray)
				: `[ ${value.map((item) => this._prettyInline(settings, item)).join(", ")} ]`;
		}

		if (this._isPlainObject(value)) {
			const entries = Object.entries(value);
			return entries.length === 0
				? this._colorize(settings, "(empty)", chalk.gray)
				: `{ ${entries
					.map(([key, entry]) => `${this._colorize(settings, key, chalk.cyanBright)}: ${this._prettyInline(settings, entry)}`)
					.join(", ")} }`;
		}

		return this._prettyScalar(settings, value);
	}

	/** A text is written like in JSON: its line breaks appear as \n, they never break the layout. */
	private _prettyScalar(settings: ConsoleSettings, value: unknown): string {
		if (value === null) return this._colorize(settings, "null", chalk.gray);
		if (typeof value === "string") return this._colorize(settings, JSON.stringify(value), chalk.gray);
		if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
			return this._colorize(settings, String(value), chalk.magentaBright);
		}
		return this._colorize(settings, format(value), chalk.white);
	}

	// ---------------------------------------------------------------------
	// 🧩 Helpers
	// ---------------------------------------------------------------------
	private _levelStyle(level: CoreLevel): ConsoleLevelStyle {
		switch (level) {
			case CoreLevel.trace:
				return { icon: "🔍", color: chalk.gray };
			case CoreLevel.debug:
				return { icon: "🔍", color: chalk.blueBright };
			case CoreLevel.info:
				return { icon: "ℹ️ ", color: chalk.cyanBright };
			case CoreLevel.warning:
				return { icon: "⚠️ ", color: chalk.hex("#FFA500") };
			case CoreLevel.error:
				return { icon: "❌", color: chalk.red };
			case CoreLevel.fatal:
				return { icon: "❌", color: chalk.bgRed.white };
		}
	}

	/**
	 * Returns true when ANSI styling is allowed.
	 *
	 * Raw output must never contain terminal styling.
	 */
	private _canUseColors(settings: ConsoleSettings): boolean {
		return settings.colorMode === true
			&& settings.displayMode === "pretty";
	}

	/**
	 * Local wall-clock time, millisecond precision: "09:27:14.479".
	 * The console shows the time only, the date belongs to logs.
	 */
	private static _localTime(ts: number): string {
		const date = new Date(ts);
		const two = (value: number) => String(value).padStart(2, "0");
		return `${two(date.getHours())}:${two(date.getMinutes())}:${two(date.getSeconds())}.${String(date.getMilliseconds()).padStart(3, "0")}`;
	}

	private _colorize(settings: ConsoleSettings, value: string, color: (value: string) => string): string {
		return this._canUseColors(settings) ? color(value) : value;
	}

	private _isPlainObject(value: unknown): value is ConsolePlainObject {
		if (typeof value !== "object" || value === null) return false;
		const proto: unknown = Object.getPrototypeOf(value);
		return proto === Object.prototype || proto === null;
	}

	private _isStructure(value: unknown): value is unknown[] | ConsolePlainObject {
		return Array.isArray(value) || this._isPlainObject(value);
	}

	/**
	 * Detects the optional result envelope { success, data }.
	 */
	private _isPrintableResult(value: unknown): value is PrintableResult {
		return this._isPlainObject(value)
			&& typeof value["success"] === "boolean"
			&& "data" in value;
	}

	/**
	 * Single-line textual representation for table and properties cells.
	 */
	private _cell(value: unknown): string {
		if (value === undefined || value === null) return "";
		if (typeof value === "string") return value;
		if (this._isStructure(value)) return this._stringify(value);
		return format(value);
	}

	private _stringify(value: unknown, space?: number): string {
		try {
			return JSON.stringify(value, null, space);
		} catch {
			return format(value);
		}
	}

	private _pad(str: string, size: number): string {
		return str.padEnd(size, " ");
	}
}
