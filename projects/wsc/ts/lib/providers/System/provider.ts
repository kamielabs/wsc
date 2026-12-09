/**
 * System Provider
 *
 * Operating system information used by WSC.
 *
 * Design principles:
 * - Minimal API.
 * - Synchronous, read only.
 * - Replaceable implementation.
 */
export interface SystemProvider {

	/**
	 * Home directory of the current user.
	 */
	homeDir(): string;
}
