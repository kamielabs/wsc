import type {
	ENVContext,
	ENVFileProvider,
	ENVParseResult,
	ENVReadResult,
	ENVRecord,
} from "@providers/ENVFile";
import type { ValidatorSchema } from "@providers/Validator";

export class ENVFileNodeProvider implements ENVFileProvider {
	private constructor(private readonly _ctx: ENVContext) { }

	public static create(ctx: ENVContext) {
		return new ENVFileNodeProvider(ctx);
	}

	public static createTest(ctx: ENVContext) {
		return new ENVFileNodeProvider(ctx);
	}

	/* -------------------------------------------------------------------------- */
	/* Raw File Operations                                                         */
	/* -------------------------------------------------------------------------- */

	public readText(file: string): string {
		const { fs, path } = this._ctx.providers;
		const resolved = path.resolve(file);

		if (!fs.exists(resolved)) {
			return "";
		}

		return fs.readText(resolved);
	}

	public writeText(file: string, content: string): void {
		const { fs, path } = this._ctx.providers;
		const resolved = path.resolve(file);
		const dir = path.dirname(resolved);

		if (!fs.exists(dir)) {
			fs.ensureDir(dir);
		}

		fs.writeText(resolved, content);
	}

	/* -------------------------------------------------------------------------- */
	/* ENV Operations                                                              */
	/* -------------------------------------------------------------------------- */

	public parse(file: string, keys: string[]): ENVRecord {
		const raw = this.readText(file);
		const allowed = new Set(keys);
		const env: ENVRecord = {};

		for (const line of raw.split(/\r?\n/)) {
			const parsed = this.parseLine(line);

			if (!parsed) {
				continue;
			}

			if (!allowed.has(parsed.key)) {
				continue;
			}

			if (parsed.key.startsWith('_')) {
				continue;
			}

			env[parsed.key] = parsed.value;
		}

		return env;
	}

	public parseAll(file: string): ENVParseResult {
		const lines = this.readText(file).split(/\r?\n/);
		const env: ENVRecord = {};

		for (const [index, line] of lines.entries()) {
			const trimmed = line.trim();

			if (trimmed.length === 0 || trimmed.startsWith("#")) {
				continue;
			}

			const parsed = this.parseLine(line);

			if (!parsed) {
				return { ok: false, reason: "invalid.line", line: index + 1 };
			}

			if (Object.hasOwn(env, parsed.key)) {
				return { ok: false, reason: "duplicate.key", line: index + 1, key: parsed.key };
			}

			env[parsed.key] = parsed.value;
		}

		return { ok: true, value: env };
	}

	public read<T>(file: string, schema: ValidatorSchema<T>): ENVReadResult<T> {
		const parsed = this.parseAll(file);
		if (!parsed.ok) return parsed;

		const validated = this._ctx.providers.validator.validate(schema, parsed.value);
		if (!validated.ok) {
			return { ok: false, reason: "invalid.format", issues: validated.issues };
		}

		return { ok: true, value: validated.value };
	}

	public merge(file: string, values: ENVRecord): void {
		const raw = this.readText(file);
		const keysToMerge = new Set(Object.keys(values));
		const mergedKeys = new Set<string>();

		const lines = raw.length > 0
			? raw.split(/\r?\n/)
			: [];

		const output = lines.map((line) => {
			const parsed = this.parseLine(line);

			if (!parsed) {
				return line;
			}

			if (!keysToMerge.has(parsed.key)) {
				return line;
			}

			if (parsed.key.startsWith('_')) {
				return line;
			}
			mergedKeys.add(parsed.key);

			return `${parsed.key}=${values[parsed.key] ?? ""}`;
		});

		const missingEntries = Object.entries(values)
			.filter(([key]) => !key.startsWith('_') && !mergedKeys.has(key));

		if (missingEntries.length > 0) {
			if (output.length > 0 && output[output.length - 1] !== "") {
				output.push("");
			}

			for (const [key, value] of missingEntries) {
				output.push(`${key}=${value}`);
			}
		}

		// POSIX text file: always end with a newline (safe `echo KEY=VALUE >> file`).
		const content = output.join("\n");
		this.writeText(file, content.endsWith("\n") ? content : `${content}\n`);
	}

	public get(file: string, key: string): string | undefined {
		return this.parse(file, [key])[key];
	}

	public write(file: string, values: ENVRecord): void {
		const lines = Object.entries(values).map(([key, value]) => `${key}=${value}`);
		this.writeText(file, `${lines.join("\n")}\n`);
	}

	public set(file: string, key: string, value: string): void {
		this.merge(file, {
			[key]: value,
		});
	}

	public ensureDefaults(file: string, defaults: ENVRecord): void {
		const current = this.parse(file, Object.keys(defaults));
		const missing: ENVRecord = {};

		for (const [key, value] of Object.entries(defaults)) {
			if (!(key in current)) {
				missing[key] = value;
			}
		}

		if (Object.keys(missing).length === 0) {
			return;
		}

		this.merge(file, missing);
	}

	public setDefaults(file: string, defaults: ENVRecord): void {
		this.merge(file, defaults);
	}

	/* -------------------------------------------------------------------------- */
	/* Internal Helpers                                                            */
	/* -------------------------------------------------------------------------- */

	private parseLine(line: string): { key: string; value: string } | null {
		const trimmed = line.trim();

		if (trimmed.length === 0) {
			return null;
		}

		if (trimmed.startsWith("#")) {
			return null;
		}

		const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);

		if (!match) {
			return null;
		}

		const key = match[1];
		const value = match[2] ?? "";

		if (!key) {
			return null;
		}

		return {
			key,
			value: value ?? "",
		};
	}
}
