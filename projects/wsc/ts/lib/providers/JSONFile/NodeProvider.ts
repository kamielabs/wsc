import { deepEqual, isRecord } from "@helpers";
import type {
	JSONContext,
	JSONFileProvider,
	JSONGetResult,
	JSONMutationFailure,
	JSONMutationResult,
	JSONParseResult,
	JSONReadResult,
	JSONSetOptions,
	JSONValue
} from "@providers/JSONFile";
import type { ValidatorSchema } from "@providers/Validator";

/**
 * Default Node.js implementation of JSONFileProvider.
 */
export class JSONFileNodeProvider implements JSONFileProvider {

	private constructor(private readonly _ctx: JSONContext) { }

	public static create(ctx: JSONContext) {
		return new JSONFileNodeProvider(ctx);
	}

	public static createTest(ctx: JSONContext) {
		return new JSONFileNodeProvider(ctx);
	}

	/* -------------------------------------------------------------------------- */
	/* File Operations                                                             */
	/* -------------------------------------------------------------------------- */

	public exists(file: string): boolean {
		const { fs, path } = this._ctx.providers;
		return fs.exists(path.resolve(file));
	}

	public parse(file: string): JSONParseResult {
		const { fs, path } = this._ctx.providers;
		const resolved = path.resolve(file);

		if (!fs.exists(resolved)) {
			return { ok: false, reason: "missing" };
		}

		try {
			const value: unknown = JSON.parse(fs.readText(resolved));
			return { ok: true, value };
		} catch {
			return { ok: false, reason: "invalid.json" };
		}
	}

	public read<T>(file: string, schema: ValidatorSchema<T>): JSONReadResult<T> {
		const parsed = this.parse(file);
		if (!parsed.ok) return parsed;

		const validated = this._ctx.providers.validator.validate(schema, parsed.value);
		if (!validated.ok) {
			return { ok: false, reason: "invalid.format", issues: validated.issues };
		}

		return { ok: true, value: validated.value };
	}

	public write(file: string, data: JSONValue): void {
		this._write(file, data);
	}

	public reset(file: string, data?: JSONValue): void {
		this._write(file, data ?? {});
	}

	/* -------------------------------------------------------------------------- */
	/* Data Access                                                                 */
	/* -------------------------------------------------------------------------- */

	public get(file: string, keyPath: string): JSONGetResult {
		const parsed = this.parse(file);
		if (!parsed.ok) return { ok: false, reason: parsed.reason, keyPath };

		const located = this._locate(parsed.value, keyPath, false);
		if (!located.ok) return { ok: false, reason: located.reason, keyPath };

		if (!Object.hasOwn(located.parent, located.key)) {
			return { ok: false, reason: "key.not.found", keyPath };
		}

		return { ok: true, value: located.parent[located.key] };
	}

	/* -------------------------------------------------------------------------- */
	/* CRUD                                                                        */
	/* -------------------------------------------------------------------------- */

	public add(file: string, keyPath: string, value: JSONValue): JSONMutationResult {
		return this._mutate(file, keyPath, true, (parent, key) => {
			if (Object.hasOwn(parent, key)) return "key.exists";
			parent[key] = value;
			return undefined;
		});
	}

	public set(file: string, keyPath: string, value: JSONValue, options?: JSONSetOptions): JSONMutationResult {
		return this._mutate(file, keyPath, false, (parent, key) => {
			if (!Object.hasOwn(parent, key)) return "key.not.found";
			if (options?.deep !== true && isRecord(parent[key]) && isRecord(value)) return "deep.required";
			parent[key] = value;
			return undefined;
		});
	}

	public del(file: string, keyPath: string): JSONMutationResult {
		return this._mutate(file, keyPath, false, (parent, key) => {
			if (!Object.hasOwn(parent, key)) return "key.not.found";
			delete parent[key];
			return undefined;
		});
	}

	/* -------------------------------------------------------------------------- */
	/* Array Helpers                                                               */
	/* -------------------------------------------------------------------------- */

	public addTo(file: string, keyPath: string, value: JSONValue): JSONMutationResult {
		return this._mutate(file, keyPath, false, (parent, key) => {
			const array = parent[key];
			if (!Object.hasOwn(parent, key)) return "key.not.found";
			if (!Array.isArray(array)) return "not.array";
			if (array.some((item) => deepEqual(item, value))) return "value.exists";
			array.push(value);
			return undefined;
		});
	}

	public delFrom(file: string, keyPath: string, value: JSONValue): JSONMutationResult {
		return this._mutate(file, keyPath, false, (parent, key) => {
			const array = parent[key];
			if (!Object.hasOwn(parent, key)) return "key.not.found";
			if (!Array.isArray(array)) return "not.array";
			const index = array.findIndex((item) => deepEqual(item, value));
			if (index === -1) return "value.not.found";
			array.splice(index, 1);
			return undefined;
		});
	}

	/* -------------------------------------------------------------------------- */
	/* Internal                                                                    */
	/* -------------------------------------------------------------------------- */

	/**
	 * Reads the document, applies the change in memory,
	 * and writes it back only when the change succeeded.
	 */
	private _mutate(
		file: string,
		keyPath: string,
		createParents: boolean,
		apply: (parent: Record<string, unknown>, key: string) => JSONMutationFailure | undefined
	): JSONMutationResult {
		const parsed = this.parse(file);
		if (!parsed.ok) return { ok: false, reason: parsed.reason, keyPath };

		const located = this._locate(parsed.value, keyPath, createParents);
		if (!located.ok) return { ok: false, reason: located.reason, keyPath };

		const failure = apply(located.parent, located.key);
		if (failure !== undefined) return { ok: false, reason: failure, keyPath };

		this._write(file, parsed.value);
		return { ok: true };
	}

	/**
	 * Walks a dotted key path down to the object holding its last key.
	 */
	private _locate(
		root: unknown,
		keyPath: string,
		createParents: boolean
	): { ok: true; parent: Record<string, unknown>; key: string } | { ok: false; reason: "key.not.found" | "not.object" } {
		if (!isRecord(root)) return { ok: false, reason: "not.object" };

		const keys = keyPath.split(".");
		const last = keys.pop();
		if (last === undefined) return { ok: false, reason: "key.not.found" };

		let parent = root;
		for (const key of keys) {
			if (!Object.hasOwn(parent, key)) {
				if (!createParents) return { ok: false, reason: "key.not.found" };
				parent[key] = {};
			}

			const child = parent[key];
			if (!isRecord(child)) return { ok: false, reason: "not.object" };
			parent = child;
		}

		return { ok: true, parent, key: last };
	}

	private _write(file: string, data: unknown): void {
		const { fs, path } = this._ctx.providers;
		const resolved = path.resolve(file);
		const dir = path.dirname(resolved);

		if (!fs.exists(dir)) {
			fs.ensureDir(dir);
		}

		fs.writeText(resolved, JSON.stringify(data, null, 4));
	}
}
