import { EslintSetup } from "@data";
import type { ToolProvider } from "@providers/Tool";
import type { ProjectType, ToolLayout, ToolSetup } from "@types";

/**
 * ESLint (capability lint).
 *
 * - Script: `eslint`, from the project directory. ESLint finds the
 *   workspace root configuration by itself. A project without any file
 *   to lint yet (new project) passes.
 * - Setup: the standard flat configuration at the workspace root (yours
 *   to edit afterwards, WSC never rewrites it) and its dev dependencies.
 */
export class EslintProvider implements ToolProvider {
	public readonly name = "eslint";

	private constructor() { }

	public static create() {
		return new EslintProvider();
	}

	public static createTest() {
		return new EslintProvider();
	}

	public scriptCommand(): string {
		return "eslint --no-error-on-unmatched-pattern";
	}

	public setup(_language: ProjectType, layout: ToolLayout): ToolSetup {
		return {
			files: [{ path: EslintSetup.configFile, content: this._config(layout.projectsPath) }],
			projectFiles: [],
			devDependencies: { ...EslintSetup.devDependencies },
			dependencyBuilds: {}
		};
	}


	public exclusions(): undefined {
		return undefined;
	}
	private _config(projectsPath: string): string {
		return [
			"// @ts-check",
			"// Created by WSC for the ts projects: yours to edit, WSC never rewrites it.",
			"",
			"import eslint from \"@eslint/js\";",
			"import { defineConfig } from \"eslint/config\";",
			"import tseslint from \"typescript-eslint\";",
			"",
			"export default defineConfig(",
			"\t{",
			"\t\tignores: [\"**/node_modules/**\", \"**/dist/**\", \"**/*.d.ts\"]",
			"\t},",
			"",
			"\teslint.configs.recommended,",
			"\ttseslint.configs.recommended,",
			"",
			"\t{",
			`\t\tfiles: ["${projectsPath}/*/**/*.ts"],`,
			"\t\trules: {",
			"\t\t\t\"@typescript-eslint/no-explicit-any\": \"error\",",
			"\t\t\t\"@typescript-eslint/no-unused-vars\": [\"warn\", {",
			"\t\t\t\targsIgnorePattern: \"^_\",",
			"\t\t\t\tvarsIgnorePattern: \"^_\",",
			"\t\t\t\tignoreRestSiblings: true",
			"\t\t\t}]",
			"\t\t}",
			"\t}",
			");",
			""
		].join("\n");
	}
}
