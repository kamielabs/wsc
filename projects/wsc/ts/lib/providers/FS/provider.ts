import type { FsWriteResult } from "@providers/FS";

/**
 * FS Provider
 *
 * Filesystem abstraction used by WSC providers.
 *
 * Responsibilities:
 * - Check file and directory existence.
 * - Read text files.
 * - Write text files.
 * - Append to text files.
 * - Create directories.
 * - Set permissions.
 *
 * Checked writes (createDirectory, createFile, writeFile) never throw: they return
 * the failure, for the engine ledger (done / not done / not attempted).
 *
 * Design principles:
 * - Minimal API.
 * - Synchronous operations.
 * - No path normalization.
 * - No business logic.
 * - No error wrapping.
 * - Replaceable implementation.
 */
export interface FsProvider {

	/**
	 * Returns whether a file or directory exists.
	 */
	exists(path: string): boolean;

	/**
	 * Reads a UTF-8 text file.
	 */
	readText(path: string): string;

	/**
	 * Writes a UTF-8 text file.
	 *
	 * Parent directories are expected to exist unless
	 * the implementation documents otherwise.
	 */
	writeText(path: string, content: string): void;

	/**
	 * Appends UTF-8 text to a file, creating it when missing.
	 *
	 * Parent directories are expected to exist.
	 */
	appendText(path: string, content: string): void;

	/**
	 * Creates a directory recursively if needed.
	 */
	ensureDir(path: string): void;

	/**
	 * Returns whether the path exists and is a directory.
	 */
	isDirectory(path: string): boolean;

	/**
	 * Lists the entry names of a directory (including dot entries).
	 */
	readDir(path: string): string[];

	/**
	 * Sets the permission bits of a file or directory (e.g. 0o600).
	 */
	setMode(path: string, mode: number): void;

	/**
	 * Creates one directory, exclusively: fails with "exists" when the path
	 * already exists. The parent directory must exist. Never throws.
	 */
	createDirectory(path: string): FsWriteResult;

	/**
	 * Creates one UTF-8 text file, exclusively: fails with "exists" when the
	 * path already exists. The parent directory must exist. Never throws.
	 */
	createFile(path: string, content: string): FsWriteResult;

	/**
	 * Writes a whole UTF-8 text file (created or replaced). The parent
	 * directory must exist. Never throws.
	 */
	writeFile(path: string, content: string): FsWriteResult;
}
