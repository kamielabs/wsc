import chalk from "chalk";
import { format } from "node:util";
import { LoggerManagerContext } from "@contexts";
import { LoggerDefaultSettings } from "@data";
import {
	CoreEventKind,
	CoreEventPhase,
	CoreEventScope,
	CoreLevel,
	OutputContent,
	OutputListenerHandler,
	RuntimeCoreEvent
} from "@kamie-oss/core";
import { LoggerManagerSettings, LoggerWriteFailedHandler, LoggerWriteFailure } from "@types";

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
 */
export class LoggerManager {
	// ---------------------------------------------------------------------
	// 🧩 Class settings and instanciation init
	// ---------------------------------------------------------------------
	private _settings: Required<LoggerManagerSettings>;
	private _failure: LoggerWriteFailure | undefined;
	private _onWriteFailed: LoggerWriteFailedHandler | undefined;

	private constructor(private readonly _ctx: LoggerManagerContext) {
		this._settings = {
			...LoggerDefaultSettings,
			..._ctx.settings
		};
	}

	public static create(ctx: LoggerManagerContext): LoggerManager {
		return new LoggerManager(ctx);
	}

	public static createTest(ctx: LoggerManagerContext): LoggerManager {
		return new LoggerManager({
			...ctx,
			settings: {
				colorMode: false,
				...ctx.settings,
			},
		});
	}

	public updateSettings(settings: Required<LoggerManagerSettings>): void {
		this._settings = settings;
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
	 * Core output listener handler: appends the rendered lines to the log
	 * file. Always returns undefined: nothing is printed.
	 */
	public readonly write: OutputListenerHandler = async (content: OutputContent): Promise<undefined> => {
		if (this._failure !== undefined) {
			return undefined;
		}

		const result = this._ctx.providers.logFile.append(this._settings.file, `${this._render(content)}\n`);

		if (!result.ok) {
			this._failure = { file: this._settings.file, detail: result.detail };
			await this._onWriteFailed?.(this._failure);
		}

		return undefined;
	};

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
	private _render(content: OutputContent): string {
		if ("kind" in content) {
			return this._renderLines(
				this._prefix(content.ts, content.level, CoreEventScope[content.scope], CoreEventPhase[content.phase]),
				this._eventBody(content),
				content.level
			);
		}

		return this._renderLines(
			this._prefix(content.ts, content.level, "console", "-"),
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

	private _prefix(ts: number, level: CoreLevel, scope: string, phase: string): string {
		const columns: string[] = [];

		if (this._settings.showTS) columns.push(LoggerManager._localDateTime(ts));
		if (this._settings.showLevel) columns.push(CoreLevel[level].toUpperCase().padEnd(7));
		if (this._settings.showScope) columns.push(scope.padEnd(7));
		if (this._settings.showPhase) columns.push(phase.toUpperCase().padEnd(10));

		return columns.map((column) => `${column} `).join("");
	}

	private _renderLines(prefix: string, body: string, level: CoreLevel): string {
		return body
			.split("\n")
			.map((line) => this._colorize(`${prefix}${line}`, level))
			.join("\n");
	}

	private _colorize(line: string, level: CoreLevel): string {
		if (!this._settings.colorMode) return line;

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
