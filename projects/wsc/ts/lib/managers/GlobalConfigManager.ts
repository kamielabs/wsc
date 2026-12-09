import { GlobalConfigManagerContext } from "@contexts";
import { ENVRecord } from "@providers/ENVFile";
import { GlobalConfigEntries, GlobalConfigEntry, GlobalConfigSetResult } from "@types";

export class GlobalConfigManager {

	private constructor(
		private readonly _ctx: GlobalConfigManagerContext,
	) { }

	public static create(ctx: GlobalConfigManagerContext) {
		return new GlobalConfigManager(ctx);
	}

	public static createTest(ctx: GlobalConfigManagerContext) {
		return new GlobalConfigManager(ctx);
	}

	/* -------------------------------------------------------------------------- */
	/* Bootstrap                                                                   */
	/* -------------------------------------------------------------------------- */

	/**
	 * Ensure the global configuration file contains every supported variable.
	 *
	 * Existing values are never modified.
	 */
	public check(
		file: string,
		entries: GlobalConfigEntries,
	): void {

		this._ctx.providers.env.ensureDefaults(
			file,
			this.toDefaults(entries),
		);

	}

	/* -------------------------------------------------------------------------- */
	/* CLI Actions                                                                  */
	/* -------------------------------------------------------------------------- */

	/**
	 * Show every configuration entry or a single one.
	 */
	public show(
		file: string,
		entries: GlobalConfigEntries,
		name?: string,
	): GlobalConfigEntries | GlobalConfigEntry | undefined {

		const config = this.read(file, entries);

		if (!name) {
			return config;
		}

		return config.find((entry) => entry.name === name);

	}

	/**
	 * Persist one configuration value.
	 */
	public set(
		file: string,
		entries: GlobalConfigEntries,
		name: string,
		value: string,
	): GlobalConfigSetResult {

		const entry = entries.find((entry) => entry.name === name);

		if (!entry) {
			return { ok: false, event: "globalConfigSettingNotFound", name };
		}

		this._ctx.providers.env.set(
			file,
			entry.env,
			value,
		);

		return { ok: true, entries: this.read(file, entries) };

	}

	/**
	 * Restore every managed variable to its default value.
	 *
	 * Unknown variables and comments are preserved.
	 */
	public reset(
		file: string,
		entries: GlobalConfigEntries,
	): GlobalConfigEntries {

		this._ctx.providers.env.setDefaults(
			file,
			this.toDefaults(entries),
		);

		return this.read(file, entries);

	}

	/* -------------------------------------------------------------------------- */
	/* Internal                                                                     */
	/* -------------------------------------------------------------------------- */

	private read(
		file: string,
		entries: GlobalConfigEntries,
	): GlobalConfigEntries {

		const parsed = this._ctx.providers.env.parse(
			file,
			entries.map((entry) => entry.env),
		);

		return entries.map((entry) => ({
			...entry,
			file: parsed[entry.env],
		})).filter((entry) => entry.file !== undefined);

	}

	private toDefaults(
		entries: GlobalConfigEntries,
	): ENVRecord {

		const env: ENVRecord = {};

		for (const entry of entries) {
			env[entry.env] = String(entry.default);
		}

		return env;

	}

}
