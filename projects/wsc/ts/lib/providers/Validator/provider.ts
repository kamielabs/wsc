import type { ValidationResult, ValidatorSchema } from "@providers/Validator";

/**
 * Validator Provider
 *
 * Contract between WSC and a schema validation library.
 * Consumers only know this contract and ValidatorSchema.
 *
 * Design principles:
 * - Synchronous operations.
 * - Never throws: failures are returned as issues.
 * - The validated value is typed by the schema, no cast.
 */
export interface ValidatorProvider {

	/**
	 * Validates an unknown value against a schema.
	 */
	validate<T>(schema: ValidatorSchema<T>, value: unknown): ValidationResult<T>;
}
