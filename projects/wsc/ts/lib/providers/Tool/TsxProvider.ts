import { TsxSetup } from "@data";
import type { ToolProvider } from "@providers/Tool";
import type { ToolSetup } from "@types";

/**
 * tsx (capability exec): runs TypeScript sources directly, tsconfig paths
 * (aliases) included. Needed by any script or dev run of a ts project.
 *
 * - Script: none, the capability is not run by WSC.
 * - Setup: its dev dependency at the workspace root.
 */
export class TsxProvider implements ToolProvider {
	public readonly name = "tsx";

	private constructor() { }

	public static create() {
		return new TsxProvider();
	}

	public static createTest() {
		return new TsxProvider();
	}

	public scriptCommand(): undefined {
		return undefined;
	}

	public setup(): ToolSetup {
		return {
			files: [],
			projectFiles: [],
			devDependencies: { ...TsxSetup.devDependencies },
			dependencyBuilds: { ...TsxSetup.dependencyBuilds }
		};
	}

	public exclusions(): undefined {
		return undefined;
	}
}
