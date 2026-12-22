import chalk from "chalk";
import { format } from "node:util";
import { LoggerManagerContext } from "@contexts";
import {
	CoreEventKind,
	CoreEventPhase,
	CoreEventScope,
	CoreLevel,
	OutputContent,
	OutputListenerHandler,
	RuntimeCoreEvent
} from "@kamie-oss/core";
import { LoggerManagerState, LoggerSettings, LoggerWriteFailedHandler, LoggerWriteFailure } from "@types";

/**
 * WSC logger.
 *
 * Registered as the runtime output listener of the Core "log" channel.
 * It writes every accepted output to the log file, one line per output
 * line, and never prints: its handler always returns undefined.
 *
 * Level and scope filtering are delegated to Core listener options.
 * On the first write failure the logger disables itself for the run and
 * reports the failure once through the registered handler.
 *
 * Created empty: unusable until init(settings), called by the globals hook
 * with the resolved global options (like a Core brick before its phase).
 */
export class LoggerManager {
	// ---------------------------------------------------------------------
	// 🧩 State: created empty, usable only once init(settings) ran
	// ---------------------------------------------------------------------
	private _state: LoggerManagerState = { initialized: false };
	private _failure: LoggerWriteFailure | undefined;
	private _onWriteFailed: LoggerWriteFailedHandler | undefined;

	private constructor(private readonly _ctx: LoggerManagerContext) { }

	public static create(ctx: LoggerManagerContext): LoggerManager {
		return new LoggerManager(ctx);
	}

	/**
	 * Same as create(): a test calls init() with its own settings.
	 */
	public static createTest(ctx: LoggerManagerContext): LoggerManager {
		return new LoggerManager(ctx);
	}

	/**
	 * Initializes the logger with the settings resolved by the globals hook
	 * (the defaults live in the global options only, @data logger.ts; file resolved).
	 * Returns the output listener handler to register on the "log" channel:
	 * there is no handler before init, so nothing can be written before it.
	 */
	public init(settings: LoggerSettings): OutputListenerHandler {
		this._state = { initialized: true, settings };
		return async (content: OutputContent): Promise<undefined> => await this._write(settings, content);
	}

	/**
	 * The settings given to init(). Before init: the event loggerNotInitialized,
	 * thrown by the caller (the logger is created but not usable yet).
	 */
	public getSettings(): { ok: true; settings: LoggerSettings } | { ok: false; event: "loggerNotInitialized" } {
		return this._state.initialized
			? { ok: true, settings: this._state.settings }
			: { ok: false, event: "loggerNotInitialized" };
	}

	/**
	 * Handler called once, on the first write failure.
	 */
	public onWriteFailed(handler: LoggerWriteFailedHandler): void {
		this._onWriteFailed = handler;
	}

	// ---------------------------------------------------------------------
	// 🧩 Output listener
	// ---------------------------------------------------------------------
	/**
	 * Core output listener handler (returned by init): appends the rendered
	 * lines to the log file. Always returns undefined: nothing is printed.
	 */
	private async _write(settings: LoggerSettings, content: OutputContent): Promise<undefined> {
		if (this._failure !== undefined) {
			return undefined;
		}

		const result = this._ctx.providers.logFile.append(settings.file, `${this._render(settings, content)}\n`);
		if (!result.ok) {
			this._failure = { file: settings.file, detail: result.detail };
			await this._onWriteFailed?.(this._failure);
		}

		return undefined;
	}

	// ---------------------------------------------------------------------
	// 🧩 Rendering
	// ---------------------------------------------------------------------
	/**
	 * Format, every column optional except the body:
	 * [date] LEVEL SCOPE PHASE name message            (message event)
	 * [date] LEVEL SCOPE PHASE name (label) [details]  (signal event)
	 * [date] LEVEL console  -  value                   (console output)
	 *
	 * A multi-line body gets the same prefix on every line.
	 */
	private _render(settings: LoggerSettings, content: OutputContent): string {
		if ("kind" in content) {
			return this._renderLines(
				settings,
				this._prefix(settings, content.ts, content.level, CoreEventScope[content.scope], CoreEventPhase[content.phase]),
				this._eventBody(content),
				content.level
			);
		}

		return this._renderLines(
			settings,
			this._prefix(settings, content.ts, content.level, "console", "-"),
			this._value(content.content),
			content.level
		);
	}

	private _eventBody(event: RuntimeCoreEvent<string>): string {
		if (event.kind === CoreEventKind.signal) {
			let body = event.name;
			if (event.label) body += ` (${event.label})`;
			if (event.details?.length) body += ` [${event.details.join(" ")}]`;
			return body;
		}

		return `${event.name} ${event.message}`;
	}

	/**
	 * Strings are written as is, anything else as one-line JSON
	 * (util.format when not serializable).
	 */
	private _value(value: unknown): string {
		if (typeof value === "string") return value;

		try {
			const json = JSON.stringify(value);
			if (json !== undefined) return json;
		} catch {
			// Circular or BigInt: fall back to util.format below.
		}

		return format(value);
	}

	private _prefix(settings: LoggerSettings, ts: number, level: CoreLevel, scope: string, phase: string): string {
		const columns: string[] = [];

		if (settings.showTS) columns.push(LoggerManager._localDateTime(ts));
		if (settings.showLevel) columns.push(CoreLevel[level].toUpperCase().padEnd(7));
		if (settings.showScope) columns.push(scope.padEnd(7));
		if (settings.showPhase) columns.push(phase.toUpperCase().padEnd(10));

		return columns.map((column) => `${column} `).join("");
	}

	private _renderLines(settings: LoggerSettings, prefix: string, body: string, level: CoreLevel): string {
		return body
			.split("\n")
			.map((line) => this._colorize(settings, `${prefix}${line}`, level))
			.join("\n");
	}

	private _colorize(settings: LoggerSettings, line: string, level: CoreLevel): string {
		if (!settings.colorMode) return line;

		switch (level) {
			case CoreLevel.trace:
				return chalk.gray(line);
			case CoreLevel.debug:
				return chalk.cyan(line);
			case CoreLevel.info:
				return chalk.blue(line);
			case CoreLevel.warning:
				return chalk.yellow(line);
			case CoreLevel.error:
				return chalk.red(line);
			case CoreLevel.fatal:
				return chalk.bgRed.white(line);
		}
	}

	/**
	 * Local date and time with offset, e.g. 2026-12-10T10:26:01.123+01:00:
	 * a log file spans days, unlike the console.
	 */
	private static _localDateTime(ts: number): string {
		const date = new Date(ts);
		const two = (value: number) => String(value).padStart(2, "0");
		const offset = -date.getTimezoneOffset();
		const sign = offset >= 0 ? "+" : "-";
		const absolute = Math.abs(offset);

		return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
			+ `T${two(date.getHours())}:${two(date.getMinutes())}:${two(date.getSeconds())}`
			+ `.${String(date.getMilliseconds()).padStart(3, "0")}`
			+ `${sign}${two(Math.floor(absolute / 60))}:${two(absolute % 60)}`;
	}
}
