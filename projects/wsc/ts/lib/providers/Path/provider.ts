/**
 * Path Provider
 *
 * Path manipulation abstraction used by WSC providers.
 *
 * Responsibilities:
 * - Resolve paths.
 * - Join path segments.
 * - Extract path information.
 *
 * Design principles:
 * - Minimal API.
 * - Pure operations (no filesystem access).
 * - No normalization policy beyond the implementation.
 * - Replaceable implementation.
 */
export interface PathProvider {

	/**
	 * Resolves one or more path segments into an absolute path.
	 */
	resolve(...paths: string[]): string;

	/**
	 * Joins path segments.
	 */
	join(...paths: string[]): string;

	/**
	 * Returns the parent directory.
	 */
	dirname(path: string): string;

	/**
	 * Returns the last portion of a path.
	 */
	basename(path: string): string;

	/**
	 * Returns the file extension.
	 */
	extname(path: string): string;
}
