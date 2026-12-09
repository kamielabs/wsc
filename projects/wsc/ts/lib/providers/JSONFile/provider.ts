import type {
	JSONGetResult,
	JSONMutationResult,
	JSONParseResult,
	JSONReadResult,
	JSONSetOptions,
	JSONValue
} from "@providers/JSONFile";
import type { ValidatorSchema } from "@providers/Validator";

/**
 * JSON File Provider
 *
 * Contract used by WSC to manage complete JSON configuration files
 * (config module and others).
 *
 * Design principles:
 * - Synchronous operations.
 * - Never throws: failures are returned as reasons, managers turn them
 *   into Core events.
 * - Never writes a file it could not read: a missing or invalid file is
 *   reported, never replaced.
 * - Key paths use dot notation ("paths.projects").
 * - Array values are compared with deep equality.
 */
export interface JSONFileProvider {

	/**
	 * Returns true if the file exists.
	 */
	exists(file: string): boolean;

	/**
	 * Strictly reads and parses a JSON file. The value is `unknown`.
	 */
	parse(file: string): JSONParseResult;

	/**
	 * Reads a JSON file and validates it against a schema.
	 * The returned value is typed by the schema.
	 */
	read<T>(file: string, schema: ValidatorSchema<T>): JSONReadResult<T>;

	/**
	 * Serializes and writes a whole JSON document (creates parent directories).
	 */
	write(file: string, data: JSONValue): void;

	/**
	 * Replaces the whole document (empty object by default).
	 */
	reset(file: string, data?: JSONValue): void;

	/**
	 * Returns the value of a key path.
	 *
	 * @example
	 * provider.get("config.json", "logging.level");
	 */
	get(file: string, keyPath: string): JSONGetResult;

	/**
	 * Adds a new key, creating missing parent objects.
	 * Fails if the key already exists.
	 */
	add(file: string, keyPath: string, value: JSONValue): JSONMutationResult;

	/**
	 * Updates an existing key.
	 * Replacing an object by an object requires { deep: true }.
	 */
	set(file: string, keyPath: string, value: JSONValue, options?: JSONSetOptions): JSONMutationResult;

	/**
	 * Removes an existing key.
	 */
	del(file: string, keyPath: string): JSONMutationResult;

	/**
	 * Appends a value to an array. Duplicates are refused.
	 */
	addTo(file: string, keyPath: string, value: JSONValue): JSONMutationResult;

	/**
	 * Removes a value from an array.
	 */
	delFrom(file: string, keyPath: string, value: JSONValue): JSONMutationResult;
}
