import type { ENVParseResult, ENVReadResult, ENVRecord } from "@providers/ENVFile";
import type { ValidatorSchema } from "@providers/Validator";

export interface ENVFileProvider {
	/**
	 * Read the raw ENV file content ("" when the file does not exist).
	 */
	readText(file: string): string;

	/**
	 * Write raw content to the ENV file.
	 */
	writeText(file: string, content: string): void;

	/**
	 * Parse only requested keys from an ENV file (lenient: invalid lines are skipped).
	 */
	parse(file: string, keys: string[]): ENVRecord;

	/**
	 * Strict parse of every variable: invalid lines and duplicate keys are failures.
	 * Comments and blank lines are ignored.
	 */
	parseAll(file: string): ENVParseResult;

	/**
	 * Strict parse validated by a schema. Never writes.
	 */
	read<T>(file: string, schema: ValidatorSchema<T>): ENVReadResult<T>;

	/**
	 * Rewrite the whole ENV file with these values only, in order.
	 * Comments, invalid lines and other variables are dropped.
	 */
	write(file: string, values: ENVRecord): void;

	/**
	 * Merge provided values into the ENV file.
	 *
	 * Existing comments, blank lines, invalid lines and unknown variables are preserved.
	 * Existing managed variables are updated.
	 * Missing managed variables are appended.
	 */
	merge(file: string, values: ENVRecord): void;

	/**
	 * Get one ENV variable.
	 */
	get(file: string, key: string): string | undefined;

	/**
	 * Set one ENV variable.
	 */
	set(file: string, key: string, value: string): void;

	/**
	 * Add missing default variables only.
	 */
	ensureDefaults(file: string, defaults: ENVRecord): void;

	/**
	 * Force known variables back to their default values.
	 */
	setDefaults(file: string, defaults: ENVRecord): void;
}
