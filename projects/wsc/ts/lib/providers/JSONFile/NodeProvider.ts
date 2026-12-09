import type { JSONContext, JSONFileProvider, JSONParseResult } from "@providers/JSONFile";

export class JSONFileNodeProvider implements JSONFileProvider {

	private constructor(private _ctx: JSONContext) { }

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

	public read<T>(file: string): T {
		const { fs, path } = this._ctx.providers;
		const resolved = path.resolve(file);

		if (!fs.exists(resolved)) {
			return {} as T;
		}

		try {
			const content = fs.readText(resolved);
			return JSON.parse(content) as T;
		} catch {
			return {} as T;
		}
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

	public write<T>(file: string, data: T): void {
		const { fs, path } = this._ctx.providers;
		const resolved = path.resolve(file);
		const dir = path.dirname(resolved);

		if (!fs.exists(dir)) {
			fs.ensureDir(dir);
		}

		fs.writeText(
			resolved,
			JSON.stringify(data, null, 4)
		);
	}

	public reset<T>(file: string, data?: T): void {
		this.write(file, data ?? ({} as T));
	}

	/* -------------------------------------------------------------------------- */
	/* Data Access                                                                 */
	/* -------------------------------------------------------------------------- */

	public getAll<T>(file: string): T {
		return this.read<T>(file);
	}

	public get<T>(file: string, keyPath: string): T | undefined {
		const data = this.read<Record<string, unknown>>(file);

		const keys = keyPath.split(".");
		let current: any = data;

		for (const key of keys) {
			if (current == null || current[key] === undefined) {
				return undefined;
			}

			current = current[key];
		}

		return current as T;
	}

	/* -------------------------------------------------------------------------- */
	/* Internal Mutator                                                            */
	/* -------------------------------------------------------------------------- */

	private mutate(
		object: Record<string, any>,
		action: "add" | "set" | "delete",
		keyPath: string,
		value?: unknown,
		options?: {
			deep?: boolean;
		},
	): void {

		const keys = keyPath.split(".");
		let current = object;

		for (let i = 0; i < keys.length - 1; i++) {
			const key = keys[i]!;

			if (!current[key] || typeof current[key] !== "object") {

				if (action === "add") {
					current[key] = {};
				} else {
					throw new Error(`Key '${key}' does not exist.`);
				}
			}

			current = current[key];
		}

		const lastKey = keys[keys.length - 1]!;

		switch (action) {

			case "add":

				if (current[lastKey] !== undefined) {
					throw new Error(`Key '${keyPath}' already exists.`);
				}

				current[lastKey] = value;
				break;

			case "set":

				if (!(lastKey in current)) {
					throw new Error(`Key '${keyPath}' does not exist.`);
				}

				if (
					!options?.deep &&
					typeof current[lastKey] === "object" &&
					typeof value === "object"
				) {
					throw new Error(
						`Key '${keyPath}' is an object. Use { deep: true }.`,
					);
				}

				current[lastKey] = value;
				break;

			case "delete":

				if (!(lastKey in current)) {
					throw new Error(`Key '${keyPath}' does not exist.`);
				}

				delete current[lastKey];
				break;
		}
	}

	/* -------------------------------------------------------------------------- */
	/* CRUD                                                                        */
	/* -------------------------------------------------------------------------- */

	public add<T>(
		file: string,
		keyPath: string,
		value: T,
		options?: {
			deep?: boolean;
		},
	): void {

		const data = this.read<Record<string, any>>(file);

		this.mutate(data, "add", keyPath, value, options);

		this.write(file, data);
	}

	public set<T>(
		file: string,
		keyPath: string,
		value: T,
		options?: {
			deep?: boolean;
		},
	): void {

		const data = this.read<Record<string, any>>(file);

		this.mutate(data, "set", keyPath, value, options);

		this.write(file, data);
	}

	public del(
		file: string,
		keyPath: string,
		options?: {
			deep?: boolean;
		},
	): void {

		const data = this.read<Record<string, any>>(file);

		this.mutate(data, "delete", keyPath, undefined, options);

		this.write(file, data);
	}

	/* -------------------------------------------------------------------------- */
	/* Array Helpers                                                               */
	/* -------------------------------------------------------------------------- */

	public addTo<T>(
		file: string,
		keyPath: string,
		value: T,
	): void {

		const data = this.read<Record<string, any>>(file);

		const array = this.get<any[]>(file, keyPath);

		if (!Array.isArray(array)) {
			throw new Error(`'${keyPath}' is not an array.`);
		}

		if (array.includes(value)) {
			throw new Error(`'${value}' already exists in '${keyPath}'.`);
		}

		array.push(value);

		this.write(file, data);
	}

	public delFrom<T>(
		file: string,
		keyPath: string,
		value: T,
	): void {

		const data = this.read<Record<string, any>>(file);

		const array = this.get<any[]>(file, keyPath);

		if (!Array.isArray(array)) {
			throw new Error(`'${keyPath}' is not an array.`);
		}

		const index = array.indexOf(value);

		if (index === -1) {
			throw new Error(`'${value}' does not exist in '${keyPath}'.`);
		}

		array.splice(index, 1);

		this.write(file, data);
	}
}
