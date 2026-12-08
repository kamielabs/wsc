import chalk from "chalk";
import { ConsoleManagerContext } from "@contexts";
import { CoreEventKind, CoreEventLevel, CoreEventPhase, RuntimeCoreEvent, CoreMessage } from "@kamie-oss/core";
import { ConsoleManagerSettings, Printable, PrintableResult, PrintableValue } from "@types";

export class ConsoleManager {
	// ---------------------------------------------------------------------
	// 🧩 Class settings and instanciation init
	// ---------------------------------------------------------------------
	private _settings: Required<ConsoleManagerSettings>;

	private constructor(ctx: ConsoleManagerContext) {
		this._settings = {
			colorMode: ctx.settings?.colorMode ?? true,
			displayMode: ctx.settings?.displayMode ?? "pretty",
			level: ctx.settings?.level ?? "info",
			showTS: ctx.settings?.showTS ?? false,
			showLevel: ctx.settings?.showLevel ?? true,
			showPhase: ctx.settings?.showPhase ?? false,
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

	public updateSettings(settings: Required<ConsoleManagerSettings>) {
		this._settings = settings;
	}


	// ---------------------------------------------------------------------
	// 🧩 Core Event display Management API
	// ---------------------------------------------------------------------
	/**
	 * Format base event prefix.
	 *
	 * Format:
	 * [time] LEVEL PHASE (optional name)
	 */
	private _formatEventBase(event: RuntimeCoreEvent<string>, withName?: boolean): string {
		const time = this._settings.showTS ? `[${this.formatTS(event.ts)}] ` : "";
		const level = this._settings.showLevel ? `${this._pad(CoreEventLevel[event.level].toUpperCase(), 7)} ` : "";
		const phase = this._settings.showPhase ? `${this._pad(CoreEventPhase[event.phase].toUpperCase(), 10)} ` : "";


		if (withName && withName === true) return `${time}${level}${phase}${event.name}`;
		return `${time}${level}${phase}`
	}

	/**
	 * Format signal event.
	 *
	 * Includes:
	 * - event name
	 * - optional label
	 * - optional details array
	 */
	private _formatEventSignal(event: RuntimeCoreEvent<string>) {
		if (event.kind !== CoreEventKind.signal) return;
		let base = this._formatEventBase(event, true)

		if (event.label) {
			base += ` (${event.label})`
		}

		if (event.details?.length) {
			base += ` [${event.details.join(" ")}]`
		}

		return base
	}

	/**
	 * Format message event.
	 *
	 * Supports:
	 * - simple content messages
	 * - structured messages (title + description)
	 */
	private _formatEventMessage(
		event: RuntimeCoreEvent<string>,
		msg: CoreMessage<string>
	): string {
		const base = this._formatEventBase(event, false);

		if ("content" in msg) {
			const content = base === "" ? `${msg.content}` : `${base}${msg.content}`;
			return content;
		}

		let fullMessage = base === "" ? `${base} ` : "";
		fullMessage += msg.title;
		if (msg.description && msg.description.trim() !== "") {
			fullMessage += `\n→ ${msg.description}`;
			return fullMessage
		}

		return fullMessage;
	}

	/**
	 * Dispatch signal printing based on level.
	 */
	private async _printEventSignal(event: RuntimeCoreEvent<string>) {

		switch (event.level) {
			case CoreEventLevel.trace:
				return this._formatEventSignal(event);
			case CoreEventLevel.debug:
				return this._formatEventSignal(event);
			case CoreEventLevel.info:
				return this._formatEventSignal(event);
			case CoreEventLevel.warning:
				return `\x1b[33m${this._formatEventSignal(event)}\x1b[0m`;
			case CoreEventLevel.error:
				return `\x1b[31m${this._formatEventSignal(event)}\x1b[0m`;
			case CoreEventLevel.fatal:
				return `\x1b[41m\x1b[37m${this._formatEventSignal(event)}\x1b[0m`;
			default:
				return;
		}
	}

	/**
	 * Dispatch message printing based on level.
	 *
	 * Performs translation before formatting.
	 */
	private async _printEventMessage(
		event: RuntimeCoreEvent<string>,
		ctx: { translate: (name: string, values?: Record<string, string>) => Promise<CoreMessage<string>> }
	): Promise<string | undefined> {
		if (event.kind !== CoreEventKind.message) return;

		const msg = await ctx.translate(event.name, event.values);

		switch (event.level) {
			case CoreEventLevel.trace:
				return this._formatEventMessage(event, msg);
			case CoreEventLevel.debug:
				return this._formatEventMessage(event, msg);
			case CoreEventLevel.info:
				return this._formatEventMessage(event, msg);
			case CoreEventLevel.warning:
				return `\x1b[33m${this._formatEventMessage(event, msg)}\x1b[0m`;
			case CoreEventLevel.error:
				return `\x1b[31m${this._formatEventMessage(event, msg)}\x1b[0m`;
			case CoreEventLevel.fatal:
				return `\x1b[41m\x1b[37m${this._formatEventMessage(event, msg)}\x1b[0m`;
			default:
				return;
		}
	}

	/**
	 * Main event handler.
	 *
	 * Behavior:
	 * - Filters events by level
	 * - Dispatches to signal or message handlers
	 *
	 * @param event - Runtime event
	 */
	public printEvent: (
		event: RuntimeCoreEvent<string>,
		ctx: { translate: (name: string, values?: Record<string, string>) => Promise<CoreMessage<string>> }
	) => Promise<string | undefined> = async (event: RuntimeCoreEvent<string>, ctx) => {
		if (!event) {
			return;
		}

		if (!this._shouldPrint(event.level)) {
			return;
		}

		if (event.kind === CoreEventKind.signal) {
			return await this._printEventSignal(event);
		} else if (event.kind === CoreEventKind.message) {
			return await this._printEventMessage(event, ctx);
		}
	}

	// ---------------------------------------------------------------------
	// 🧩 Helpers
	// ---------------------------------------------------------------------
	/**
	 * Returns true when ANSI styling is allowed.
	 *
	 * Raw output must never contain terminal styling.
	 */
	private _canUseColors(): boolean {
		return this._settings.colorMode === true
			&& this._settings.displayMode === "pretty";
	}

	private _shouldPrint(level: CoreEventLevel): boolean {
		const min = CoreEventLevel[this._settings.level];

		return level >= min;
	}

	/**
	 * Detects the optional console-level result envelope.
	 */
	private _isPrintableResult(
		payload: Printable
	): payload is PrintableResult {
		return (
			typeof payload === "object"
			&& payload !== null
			&& !Array.isArray(payload)
			&& "success" in payload
			&& typeof payload.success === "boolean"
			&& "data" in payload
		);
	}

	/**
	 * Applies a color only when terminal styling is enabled.
	 */
	private _colorize(
		value: string,
		color: (value: string) => string
	): string {
		return this._canUseColors()
			? color(value)
			: value;
	}

	private formatTS(value: number | string | Date): string {
		if (value instanceof Date) return value.toISOString();
		if (typeof value === "number") return new Date(value).toISOString();
		return value;
	}

	/**
	 * Pad string to fixed size.
	 */
	private _pad(str: string, size: number): string {
		return str.padEnd(size, " ");
	}
	public blank(): void {
		console.log("");
	}

	public title(value: string): void {
		console.log(value);
		console.log("─".repeat(value.length));
	}

	public separator(width = 60): void {
		console.log("─".repeat(width));
	}


	/**
	 * Extracts the printable value from a result envelope.
	 */
	private _unwrap(payload: Printable): {
		success?: boolean;
		data: PrintableValue;
	} {
		if (this._isPrintableResult(payload)) {
			return {
				success: payload.success,
				data: payload.data,
			};
		}

		return { data: payload };
	}

	/**
	 * Safely serializes a printable value.
	 */
	private _stringify(value: unknown): string {
		if (typeof value === "string") {
			return value;
		}

		try {
			return JSON.stringify(value);
		} catch {
			return String(value);
		}
	}

	/**
	 * Formats structured output according to displayMode.
	 */
	private _formatData(data: PrintableValue): string {
		if (typeof data === "string") {
			return data;
		}

		if (Array.isArray(data)) {
			if (data.length === 0) {
				return this._colorize("(empty list)", chalk.gray);
			}

			return data
				.map((item) => `- ${item}`)
				.join("\n");
		}

		if (this._settings.displayMode === "raw") {
			return JSON.stringify(data, null, 2);
		}

		return this._pretty(data);
	}

	/**
	 * Formats output with an optional semantic icon.
	 */
	private _formatWithIcon(
		icon: string,
		color: (value: string) => string,
		data: PrintableValue
	): string {
		const formatted = this._formatData(data);

		if (typeof data === "string") {
			return this._colorize(`${icon} ${formatted}`, color);
		}

		const header = this._colorize(icon, color);

		return `${header}\n${formatted}`;
	}

	/**
	 * Recursively formats objects for human-readable terminal output.
	*/
	private _pretty(
		value: unknown,
		indent = 0
	): string {
		if (value === null) {
			return this._colorize("null", chalk.gray);
		}

		if (typeof value !== "object") {
			return this._colorize(String(value), chalk.white);
		}

		if (Array.isArray(value)) {
			if (value.length === 0) {
				return this._colorize("(empty list)", chalk.gray);
			}

			return value
				.map((item) => {
					if (typeof item === "object" && item !== null) {
						return this._pretty(item, indent + 1);
					}

					return `${" ".repeat(indent * 2)}- ${this._pretty(item)}`;
				})
				.join("\n");
		}

		const pad = " ".repeat(indent * 2);

		return Object.entries(value)
			.map(([key, entry]) => {
				const formattedKey = this._colorize(key, chalk.cyanBright);

				if (typeof entry === "object" && entry !== null) {
					return `${pad}${formattedKey}:\n${this._pretty(entry, indent + 1)}`;
				}

				const formattedValue =
					typeof entry === "string"
						? this._colorize(`"${entry}"`, chalk.gray)
						: this._colorize(String(entry), chalk.magentaBright);

				return `${pad}${formattedKey}: ${formattedValue}`;
			})
			.join("\n");
	}


	// ---------------------------------------------------------------------
	// 🧩 Public API
	// ---------------------------------------------------------------------
	public object(obj: Record<string, unknown>): void {
		console.log(this._formatData(obj));
	}

	public properties(data: Record<string, unknown>): void {
		if (this._settings.displayMode === "raw") {
			console.log(JSON.stringify(data, null, 2));
			return;
		}

		const entries = Object.entries(data);

		if (entries.length === 0) {
			console.log(this._colorize("(empty)", chalk.gray));
			return;
		}

		const width = Math.max(...entries.map(([key]) => key.length));

		for (const [key, value] of entries) {
			const k = this._colorize(
				key.padEnd(width),
				chalk.cyanBright
			);

			console.log(`${k} : ${String(value ?? "")}`);
		}
	}

	public table(rows: Array<Record<string, unknown>>): void {
		if (rows.length === 0) {
			console.log(this._colorize("(empty)", chalk.gray));
			return;
		}

		if (this._settings.displayMode === "raw") {
			console.log(JSON.stringify(rows, null, 2));
			return;
		}

		const headers = Object.keys(rows[0]!);

		const widths = headers.map((header) => {
			const values = rows.map((row) => String(row[header] ?? ""));
			return Math.max(header.length, ...values.map((value) => value.length));
		});

		const headerLine = headers
			.map((header, index) =>
				this._colorize(
					header.padEnd(widths[index]!),
					chalk.cyanBright,
				),
			)
			.join("  ");

		const separator = this._colorize(
			widths
				.map((width) => "─".repeat(width))
				.join("──"),
			chalk.gray,
		);

		console.log(headerLine);
		console.log(separator);

		for (const row of rows) {
			const line = headers
				.map((header, index) =>
					String(row[header] ?? "").padEnd(widths[index]!),
				)
				.join("  ");

			console.log(line);
		}
	}

	// ---------------------------------------------------------------------
	// Public output formatting API
	// ---------------------------------------------------------------------

	/**
	 * Passthrough without semantic icon.
	 */
	public raw(payload: Printable): void {
		// if (!this.canDisplay()) {
		// 	return;
		// }

		console.log(this._formatData(this._unwrap(payload).data));
	}

	/**
	 * Low-level trace output.
	 */
	public trace(payload: Printable): void {
		// if (!this.canDisplay()) {
		// 	return;
		// }

		console.debug(this._formatWithIcon(
			"🔍",
			chalk.gray,
			this._unwrap(payload).data
		));
	}

	/**
	 * Debug output.
	 */
	public debug(payload: Printable): void {
		// if (!this.canDisplay()) {
		// 	return;
		// }

		console.debug(this._formatWithIcon(
			"🔍",
			chalk.blueBright,
			this._unwrap(payload).data
		));
	}

	/**
	 * Informational output.
	 */
	public info(payload: Printable): void {
		// if (!this.canDisplay()) {
		// 	return;
		// }

		console.info(this._formatWithIcon(
			"ℹ️",
			chalk.cyanBright,
			this._unwrap(payload).data
		));
	}

	/**
	 * Successful operation output.
	 *
	 * A failed PrintableResult is routed to error formatting.
	 */
	public success(payload: Printable): void {
		// if (!this.canDisplay()) {
		// 	return;
		// }

		const result = this._unwrap(payload);

		if (result.success === false) {
			return this.error(result.data);
		}

		console.info(this._formatWithIcon(
			"✅",
			chalk.green,
			result.data
		));
	}

	/**
	 * Warning output.
	 */
	public warn(payload: Printable): void {
		// if (!this.canDisplay()) {
		// 	return;
		// }

		console.warn(this._formatWithIcon(
			"⚠️",
			chalk.hex("#FFA500"),
			this._unwrap(payload).data
		));
	}

	/**
	 * Error output.
	 */
	public error(payload: Printable): void {
		// if (!this.canDisplay()) {
		// 	return;
		// }

		console.error(this._formatWithIcon(
			"❌",
			chalk.red,
			this._unwrap(payload).data
		));
	}

	/**
	 * Neutral command result.
	 */
	public result(payload: Printable): void {
		// if (!this.canDisplay()) {
		// 	return;
		// }

		console.log(this._formatData(this._unwrap(payload).data));
	}

	/**
	 * Formats either a successful result or an error result.
	 */
	public print(payload: Printable): void {
		// if (!this.canDisplay()) {
		// 	return;
		// }

		const result = this._unwrap(payload);

		if (result.success === false) {
			return this.error(result.data);
		}

		return this.result(result.data);
	}

	/**
	 * Forces structured object formatting.
	 */
	public printObject(
		value: Record<string, unknown>,
		mode?: "raw" | "pretty"
	): void {
		// if (!this.canDisplay()) {
		// 	return;
		// }

		const activeMode = mode ?? this._settings.displayMode;

		if (activeMode === "raw") {
			console.log(JSON.stringify(value, null, 2));
		}

		console.log(this._pretty(value));
	}

}
