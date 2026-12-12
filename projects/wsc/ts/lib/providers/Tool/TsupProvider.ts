import { TsupExclusions, TsupSetup } from "@data";
import type { ToolProvider } from "@providers/Tool";
import type { ExclusionSet, ToolSetup } from "@types";

/**
 * tsup (capability bundle).
 *
 * - Script: `tsup`, from the project directory (its tsup.config.ts).
 * - Setup, aligned on Core:
 *   - project: `tsup.config.ts`, ESM bundle of `ts/index.ts` with its
 *     declarations in `dist/` (yours to edit afterwards, WSC never rewrites it);
 *   - workspace root: its dev dependency, and the esbuild build script allowed.
 * - Exclusions: `dist/` (build output), through the workspace exclusions.
 */
export class TsupProvider implements ToolProvider {
	public readonly name = "tsup";

	private constructor() { }

	public static create() {
		return new TsupProvider();
	}

	public static createTest() {
		return new TsupProvider();
	}

	public scriptCommand(): string {
		return "tsup";
	}

	public setup(): ToolSetup {
		return {
			files: [],
			projectFiles: [{ path: TsupSetup.projectFile, content: this._config() }],
			devDependencies: { ...TsupSetup.devDependencies },
			dependencyBuilds: { ...TsupSetup.dependencyBuilds }
		};
	}

	public exclusions(): ExclusionSet {
		return TsupExclusions;
	}

	private _config(): string {
		return [
			"// Created by WSC: yours to edit, WSC never rewrites it.",
			"import { defineConfig } from \"tsup\";",
			"",
			"export default defineConfig({",
			`\tentry: ["${TsupSetup.entry}"],`,
			`\toutDir: "${TsupSetup.outDir}",`,
			"\tformat: [\"esm\"],",
			"\ttarget: \"es2022\",",
			"\tclean: true,",
			"\tdts: true",
			"});",
			""
		].join("\n");
	}
}
