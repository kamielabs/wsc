import { TscSetup } from "@data";
import type { ToolProvider } from "@providers/Tool";
import type { ProjectType, ToolLayout, ToolSetup } from "@types";

/**
 * TypeScript compiler (capability typecheck).
 *
 * - Script: `tsc --noEmit`, from the project directory (its tsconfig.json).
 * - Setup, aligned on Core:
 *   - workspace root: `tsconfig.base.json` (shared compiler options) and
 *     `tsconfig.node.json` (Node runtime types), their dev dependencies;
 *   - project: `tsconfig.json` extending both, sources under `ts/`.
 *   Every file is yours to edit afterwards: WSC never rewrites it.
 */
export class TscProvider implements ToolProvider {
	public readonly name = "tsc";

	private constructor() { }

	public static create() {
		return new TscProvider();
	}

	public static createTest() {
		return new TscProvider();
	}

	public scriptCommand(): string {
		return "tsc --noEmit";
	}

	public setup(_language: ProjectType, layout: ToolLayout): ToolSetup {
		return {
			files: [
				{ path: TscSetup.baseFile, content: this._json({ compilerOptions: TscSetup.compilerOptions }) },
				{ path: TscSetup.nodeFile, content: this._json({ compilerOptions: { types: ["node"] } }) }
			],
			projectFiles: [
				{
					path: TscSetup.projectFile,
					content: this._json({
						extends: [
							`${layout.rootFromProject}/${TscSetup.baseFile}`,
							`${layout.rootFromProject}/${TscSetup.nodeFile}`
						],
						include: [`${TscSetup.sourceDir}/**/*.ts`, `${TscSetup.testsDir}/**/*.ts`]
					})
				}
			],
			devDependencies: { ...TscSetup.devDependencies },
			dependencyBuilds: {}
		};
	}


	public exclusions(): undefined {
		return undefined;
	}
	private _json(value: object): string {
		return `${JSON.stringify(value, null, 2)}\n`;
	}
}
