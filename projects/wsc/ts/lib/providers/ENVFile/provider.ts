import type { ENVRecord } from "@providers/ENVFile";

export interface ENVFileProvider {
	/**
	 * Read the raw ENV file content.
	 */
	read(file: string): string;

	/**
	 * Write raw content to the ENV file.
	 */
	write(file: string, content: string): void;

	/**
	 * Parse only requested keys from an ENV file.
	 */
	parse(file: string, keys: string[]): ENVRecord;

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
