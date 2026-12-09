import type { JSONParseResult } from "@providers/JSONFile";

export interface JSONFileProvider {
	/**
	 * Read and parse a JSON file.
	 */
	read<T>(file: string): T;

	/**
	 * Strictly read and parse a JSON file.
	 *
	 * Unlike read(), never falls back to an empty object:
	 * a missing file or an invalid content is reported.
	 */
	parse(file: string): JSONParseResult;

	/**
	 * Serialize and write a JSON file.
	 */
	write<T>(file: string, data: T): void;

	/**
	 * Returns the entire JSON object.
	 */
	getAll<T>(file: string): T;

	/**
	 * Returns the value of a JSON key using dot notation.
	 *
	 * @example
	 * provider.get("config.json", "logging.level");
	 */
	get<T>(file: string, keyPath: string): T | undefined;

	/**
	 * Adds a new JSON key.
	 * Fails if the key already exists.
	 */
	add<T>(
		file: string,
		keyPath: string,
		value: T,
		options?: {
			deep?: boolean;
		},
	): void;

	/**
	 * Updates an existing JSON key.
	 * Fails if the key does not exist.
	 */
	set<T>(
		file: string,
		keyPath: string,
		value: T,
		options?: {
			deep?: boolean;
		},
	): void;

	/**
	 * Removes an existing JSON key.
	 */
	del(
		file: string,
		keyPath: string,
		options?: {
			deep?: boolean;
		},
	): void;

	/**
	 * Replaces the entire JSON document.
	 */
	reset<T>(file: string, data?: T): void;

	/**
	 * Returns true if the file exists.
	 */
	exists(file: string): boolean;

	/**
	 * Adds a value to an array.
	 */
	addTo<T>(
		file: string,
		keyPath: string,
		value: T,
	): void;

	/**
	 * Removes a value from an array.
	 */
	delFrom<T>(
		file: string,
		keyPath: string,
		value: T,
	): void;
}
