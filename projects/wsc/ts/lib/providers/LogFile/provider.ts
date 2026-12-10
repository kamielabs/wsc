import type { LogFileAppendResult } from "@providers/LogFile";

/**
 * LogFile Provider
 *
 * Log file storage used by the WSC logger.
 *
 * Responsibilities:
 * - Append text to a log file, creating its directory when missing.
 * - Report write failures as results: writing a log never throws.
 *
 * Later: rotation and retention belong here.
 */
export interface LogFileProvider {

	/**
	 * Appends text to the log file.
	 */
	append(file: string, content: string): LogFileAppendResult;
}
