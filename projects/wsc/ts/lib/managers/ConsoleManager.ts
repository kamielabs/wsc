import chalk from "chalk";
import { format } from "node:util";
import { ConsoleManagerContext } from "@contexts";
import { ConsoleDefaultSettings } from "@data";
import {
	CoreEventKind,
	CoreEventPhase,
	CoreLevel,
	OutputContent,
	OutputListenerHandler,
	RuntimeCoreEvent
} from "@kamie-oss/core";
import { ConsoleLevelStyle, ConsoleManagerSettings, ConsolePlainObject, PrintableResult } from "@types";

/**
 * WSC console renderer.
 *
 * Registered as the runtime output listener of the Core "default" channel.
 * It never prints by itself: it renders an output to a string and lets
 * Core write it through the native console method matching the level.
 *
 * Level and scope filtering are delegated to Core listener options.
 * The quiet setting suppresses every output.
 */
export class ConsoleManager {
	// ---------------------------------------------------------------------
	// 🧩 Class settings and instanciation init
	// ---------------------------------------------------------------------
	private _settings: Required<ConsoleManagerSettings>;

	private constructor(ctx: ConsoleManagerContext) {
		this._settings = {
			...ConsoleDefaultSettings,
			...ctx.settings
		};
	}

	public static create(ctx: ConsoleManagerContext = {}): ConsoleManager {
		return new ConsoleManager(ctx);
	}

	public static createTest(ctx: ConsoleManagerContext = {}): ConsoleManager {
		return new ConsoleManager({
			...ctx,
			settings: {
				colorMode: false,
				displayMode: "raw",
				showTS: false,
				showLevel: false,
				showPhase: false,
				...ctx.settings,
			},
		});
	}

	public updateSettings(settings: Required<ConsoleManagerSettings>): void {
		this._settings = settings;
	}

	// ---------------------------------------------------------------------
	// 🧩 Output listener
	// ---------------------------------------------------------------------
	/**
	 * Core output listener handler.
	 *
	 * - Events are rendered with their optional prefix (time, level, phase).
	 * - Console outputs are rendered according to their value type,
	 *   with the optional time prefix on every line (unless prefix: false).
	 * - Returns undefined when quiet: nothing is printed.
	 */
	public readonly print: OutputListenerHandler = (content: OutputContent): string | undefined => {
		if (this._settings.quiet) {
			return undefined;
		}

		if ("kind" in content) {
			return this._renderEvent(content);
		}

		// prefix: false (e.g. Core help and version): nothing prepended, neither icon nor time.
		if (!content.prefix) return this._renderValue(content.content, content.level, false);

		const rendered = this._renderValue(content.content, content.level, true);
		if (!this._settings.showTS) return rendered;

		// Every line of a multi-line value (table, properties, JSON) gets the same time.
		const time = `${this._colorize(ConsoleManager._localTime(content.ts), chalk.gray)} `;
		return rendered.split("\n").map((line) => `${time}${line}`).join("\n");
	};

	// ---------------------------------------------------------------------
	// 🧩 Events rendering
	// ---------------------------------------------------------------------
	/**
	 * Format:
	 * [time] LEVEL PHASE name (label) [details]   (signal)
	 * [time] LEVEL PHASE message                  (message)
	 */
	private _renderEvent(event: RuntimeCoreEvent<string>): string {
		const prefix = this._formatEventPrefix(event);
		let body: string;

		if (event.kind === CoreEventKind.signal) {
			body = event.name;
			if (event.label) body += ` (${event.label})`;
			if (event.details?.length) body += ` [${event.details.join(" ")}]`;
		} else {
			body = event.message;
		}

		return this._colorize(`${prefix}${body}`, this._levelStyle(event.level).color);
	}

	private _formatEventPrefix(event: RuntimeCoreEvent<string>): string {
		const time = this._settings.showTS ? `${this._colorize(ConsoleManager._localTime(event.ts), chalk.gray)} ` : "";
		const level = this._settings.showLevel ? `${this._pad(CoreLevel[event.level].toUpperCase(), 7)} ` : "";
		const phase = this._settings.showPhase ? `${this._pad(CoreEventPhase[event.phase].toUpperCase(), 10)} ` : "";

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
	private _renderValue(value: unknown, level: CoreLevel, icon: boolean): string {
		if (this._isPrintableResult(value)) {
			if (value.success) {
				return this._renderWithStyle(value.data, { icon: "✅", color: chalk.green }, icon);
			}
			return this._renderWithStyle(value.data, this._levelStyle(CoreLevel.error), icon);
		}

		return this._renderWithStyle(value, this._levelStyle(level), icon);
	}

	private _renderWithStyle(value: unknown, style: ConsoleLevelStyle, icon: boolean): string {
		if (
			typeof value === "string"
			|| typeof value === "number"
			|| typeof value === "boolean"
			|| typeof value === "bigint"
		) {
			return this._colorize(icon ? `${style.icon} ${String(value)}` : String(value), style.color);
		}

		if (Array.isArray(value) || this._isPlainObject(value)) {
			return this._formatStructure(value);
		}

		return this._colorize(format(value), style.color);
	}

	/**
	 * Structured data rendering according to displayMode.
	 */
	private _formatStructure(value: unknown[] | ConsolePlainObject): string {
		if (this._settings.displayMode === "raw") {
			return this._stringify(value, 2);
		}

		if (Array.isArray(value)) {
			if (value.length === 0) {
				return this._colorize("(empty list)", chalk.gray);
			}
			if (value.every((item) => this._isPlainObject(item))) {
				return this._formatTable(value);
			}
			return this._pretty(value);
		}

		if (Object.keys(value).length === 0) {
			return this._colorize("(empty)", chalk.gray);
		}

		if (Object.values(value).every((entry) => !this._isStructure(entry))) {
			return this._formatProperties(value);
		}

		return this._pretty(value);
	}

	/**
	 * Flat object: aligned "key : value" lines.
	 */
	private _formatProperties(data: ConsolePlainObject): string {
		const entries = Object.entries(data);
		const width = Math.max(...entries.map(([key]) => key.length));

		return entries
			.map(([key, value]) => `${this._colorize(key.padEnd(width), chalk.cyanBright)} : ${this._cell(value)}`)
			.join("\n");
	}

	/**
	 * Array of plain objects: header, separator and aligned rows.
	 * Columns are the union of keys, in order of first appearance.
	 */
	private _formatTable(rows: ConsolePlainObject[]): string {
		const headers = [...new Set(rows.flatMap((row) => Object.keys(row)))];
		const widths = headers.map((header) =>
			Math.max(header.length, ...rows.map((row) => this._cell(row[header]).length))
		);

		const headerLine = headers
			.map((header, index) => this._colorize(header.padEnd(widths[index]!), chalk.cyanBright))
			.join("  ");

		const separator = this._colorize(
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
	 */
	private _pretty(value: unknown, indent = 0): string {
		const pad = " ".repeat(indent * 2);

		if (value === null) {
			return this._colorize("null", chalk.gray);
		}

		if (Array.isArray(value)) {
			if (value.length === 0) {
				return `${pad}${this._colorize("(empty list)", chalk.gray)}`;
			}
			return value
				.map((item) => this._isStructure(item)
					? this._pretty(item, indent + 1)
					: `${pad}- ${this._prettyScalar(item)}`)
				.join("\n");
		}

		if (this._isPlainObject(value)) {
			return Object.entries(value)
				.map(([key, entry]) => {
					const formattedKey = this._colorize(key, chalk.cyanBright);
					if (this._isStructure(entry)) {
						return `${pad}${formattedKey}:\n${this._pretty(entry, indent + 1)}`;
					}
					return `${pad}${formattedKey}: ${this._prettyScalar(entry)}`;
				})
				.join("\n");
		}

		return `${pad}${this._prettyScalar(value)}`;
	}

	private _prettyScalar(value: unknown): string {
		if (value === null) return this._colorize("null", chalk.gray);
		if (typeof value === "string") return this._colorize(`"${value}"`, chalk.gray);
		if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
			return this._colorize(String(value), chalk.magentaBright);
		}
		return this._colorize(format(value), chalk.white);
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
	private _canUseColors(): boolean {
		return this._settings.colorMode === true
			&& this._settings.displayMode === "pretty";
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

	private _colorize(value: string, color: (value: string) => string): string {
		return this._canUseColors() ? color(value) : value;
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
