import { VitestSetup } from "@data";
import type { ToolProvider } from "@providers/Tool";
import type { ToolSetup } from "@types";

/**
 * Vitest (capability test).
 *
 * - Script: `vitest run --passWithNoTests`, from the project directory.
 *   A project without any test yet (new project) passes.
 * - Setup: its dev dependency at the workspace root. No configuration file:
 *   the Vitest defaults find the `*.test.ts` files of the project.
 */
export class VitestProvider implements ToolProvider {
	public readonly name = "vitest";

	private constructor() { }

	public static create() {
		return new VitestProvider();
	}

	public static createTest() {
		return new VitestProvider();
	}

	public scriptCommand(): string {
		return "vitest run --passWithNoTests";
	}

	public setup(): ToolSetup {
		return {
			files: [],
			projectFiles: [],
			devDependencies: { ...VitestSetup.devDependencies },
			dependencyBuilds: {}
		};
	}

	public exclusions(): undefined {
		return undefined;
	}
}
