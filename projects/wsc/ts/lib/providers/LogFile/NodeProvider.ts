import type { LogFileAppendResult, LogFileContext, LogFileProvider } from "@providers/LogFile";

/**
 * Default implementation of LogFileProvider, on top of the FS and Path providers.
 */
export class LogFileNodeProvider implements LogFileProvider {
	private constructor(private readonly _ctx: LogFileContext) { }

	public static create(ctx: LogFileContext) {
		return new LogFileNodeProvider(ctx);
	}

	public static createTest(ctx: LogFileContext) {
		return new LogFileNodeProvider(ctx);
	}

	public append(file: string, content: string): LogFileAppendResult {
		const { fs, path } = this._ctx.providers;
		const resolved = path.resolve(file);

		try {
			fs.ensureDir(path.dirname(resolved));
			fs.appendText(resolved, content);
			return { ok: true };
		} catch (error) {
			return { ok: false, reason: "write.failed", detail: error instanceof Error ? error.message : String(error) };
		}
	}
}
