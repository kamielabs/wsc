import type { ValidationIssue, ValidationResult, ValidatorProvider, ValidatorSchema } from "@providers/Validator";

/**
 * zod implementation of ValidatorProvider.
 */
export class ZodValidatorProvider implements ValidatorProvider {
	private constructor() { }

	public static create() {
		return new ZodValidatorProvider();
	}

	public static createTest() {
		return new ZodValidatorProvider();
	}

	public validate<T>(schema: ValidatorSchema<T>, value: unknown): ValidationResult<T> {
		const result = schema.safeParse(value);

		if (result.success) {
			return { ok: true, value: result.data };
		}

		const issues: ValidationIssue[] = result.error.issues.flatMap((issue): ValidationIssue[] => {
			const parent = issue.path.map(String);

			if (issue.code === "unrecognized_keys") {
				return issue.keys.map((key) => ({ kind: "unknown.key", path: [...parent, key].join(".") }));
			}

			return [{ kind: "invalid", path: parent.join(".") }];
		});

		return { ok: false, issues };
	}
}
