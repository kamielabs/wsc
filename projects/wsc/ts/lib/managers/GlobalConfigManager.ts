import { GlobalConfigManagerContext } from "@contexts";
import { GlobalConfigBackupSuffix } from "@data";
import { ENVReadResult, ENVRecord } from "@providers/ENVFile";
import { GlobalConfigSchemas } from "@schemas";
import {
	GlobalConfigEntries,
	GlobalConfigEntry,
	GlobalConfigResetResult,
	GlobalConfigSetResult,
	GlobalConfigStageSchemas,
	GlobalConfigValidateResult,
	GlobalConfigValues
} from "@types";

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

	/**
	 * Strictly validates the global configuration of a stage. Read only.
	 *
	 * 1. The file: entirely managed by WSC, every managed variable required,
	 *    any unknown variable, invalid line or duplicate is an error.
	 * 2. The process environment overrides of the managed variables
	 *    (Core reads them before the file): same value rules.
	 *
	 * Values are checked as raw text, before any Core conversion
	 * (Core silently falls back to the default on an invalid boolean).
	 */
	public validate(
		file: string,
		stage: string,
		envs: Readonly<Record<string, string | undefined>>,
	): GlobalConfigValidateResult {

		const schemas = this.schemas(stage);
		if (schemas === undefined) {
			return { ok: false, event: "globalConfigUnsupportedStage", file, detail: stage };
		}

		const read = this._ctx.providers.env.read(file, schemas.file);
		if (!read.ok) {
			return { ok: false, file, ...this.failure(read) };
		}

		const overrides: ENVRecord = {};
		for (const key of Object.keys(read.value)) {
			const value = envs[key];
			if (value !== undefined) {
				overrides[key] = value;
			}
		}

		const validated = this._ctx.providers.validator.validate(schemas.env, overrides);
		if (!validated.ok) {
			return { ok: false, event: "globalConfigInvalidEnv", file, detail: validated.issues[0]?.path ?? "" };
		}

		return { ok: true, values: read.value };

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

		return config.find((entry) => entry.key === name);

	}

	/**
	 * Persist one configuration value.
	 *
	 * The whole file is validated with the new value first:
	 * nothing is written when it would become invalid, nor when `dryRun`
	 * (validation only).
	 */
	public set(
		file: string,
		stage: string,
		entries: GlobalConfigEntries,
		name: string,
		value: string,
		dryRun: boolean,
	): GlobalConfigSetResult {

		const entry = entries.find((entry) => entry.key === name);

		if (!entry) {
			return { ok: false, event: "globalConfigSettingNotFound", name, value };
		}

		const schemas = this.schemas(stage);
		if (schemas === undefined) {
			return { ok: false, event: "globalConfigUnsupportedStage", name, value, file, detail: stage };
		}

		const current = this._ctx.providers.env.read(file, schemas.file);
		if (!current.ok) {
			return { ok: false, name, value, file, ...this.failure(current) };
		}

		const candidate: GlobalConfigValues = { ...current.value, [entry.env]: value };
		if (!this._ctx.providers.validator.validate(schemas.file, candidate).ok) {
			return { ok: false, event: "globalConfigSetInvalidValue", name, value };
		}

		if (dryRun) {
			return { ok: true, event: "globalConfigSetDone", name, env: entry.env, value, file, entries };
		}

		this._ctx.providers.env.set(
			file,
			entry.env,
			value,
		);

		return { ok: true, event: "globalConfigSetDone", name, env: entry.env, value, file, entries: this.read(file, entries) };

	}

	/**
	 * Rewrite the whole file with the default value of every managed variable.
	 *
	 * Works on an invalid file (its recovery action): nothing of it is kept,
	 * except a copy of the previous content (`<file>.bak`) when there was one.
	 */
	public reset(
		file: string,
		entries: GlobalConfigEntries,
	): GlobalConfigResetResult {

		const { env } = this._ctx.providers;
		const previous = env.readText(file);
		const backup = previous === "" ? undefined : `${file}${GlobalConfigBackupSuffix}`;

		if (backup !== undefined) {
			env.writeText(backup, previous);
		}

		env.write(file, this.toDefaults(entries));

		return { file, backup, entries: this.read(file, entries) };

	}

	/* -------------------------------------------------------------------------- */
	/* Internal                                                                     */
	/* -------------------------------------------------------------------------- */

	private schemas(stage: string): GlobalConfigStageSchemas | undefined {
		switch (stage) {
			case "default":
			case "release":
				return GlobalConfigSchemas[stage];
			default:
				return undefined;
		}
	}

	/**
	 * Maps a failed strict read to its Core event and detail.
	 * Unknown variables are reported first: the most likely cause (typo, other stage).
	 */
	private failure<T>(
		read: Exclude<ENVReadResult<T>, { ok: true }>,
	): Pick<Extract<GlobalConfigValidateResult, { ok: false }>, "event" | "detail"> {

		switch (read.reason) {
			case "invalid.line":
				return { event: "globalConfigInvalidLine", detail: String(read.line) };
			case "duplicate.key":
				return { event: "globalConfigDuplicateKey", detail: read.key };
			case "invalid.format": {
				const issue = read.issues.find((candidate) => candidate.kind === "unknown.key") ?? read.issues[0];
				return {
					event: issue?.kind === "unknown.key" ? "globalConfigUnknownKey" : "globalConfigInvalidValue",
					detail: issue?.path ?? ""
				};
			}
		}

	}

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
