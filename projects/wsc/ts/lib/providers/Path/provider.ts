/**
 * Path Provider
 *
 * Path manipulation abstraction used by WSC providers.
 *
 * Responsibilities:
 * - Resolve paths.
 * - Join path segments.
 * - Extract path information.
 * - Compare paths (containment, relative form).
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

	/**
	 * Returns the relative path from one path to another.
	 */
	relative(from: string, to: string): string;

	/**
	 * Returns whether the path is absolute.
	 */
	isAbsolute(path: string): boolean;

	/**
	 * Returns whether target is root itself or lies inside it
	 * (both resolved first).
	 */
	contains(root: string, target: string): boolean;

	/**
	 * Splits a path into its segments.
	 */
	segments(path: string): string[];

	/**
	 * Returns the path with "/" separators (portable, for persisted values).
	 */
	toPortable(path: string): string;
}
