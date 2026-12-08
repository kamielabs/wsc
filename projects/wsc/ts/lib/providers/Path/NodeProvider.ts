import path from "node:path";

import type { PathProvider } from "@providers/Path";


/**
 * Default Node.js implementation of PathProvider.
 */
export class PathNodeProvider implements PathProvider {

	private constructor() { }

	public static create() {
		return new PathNodeProvider();
	}

	public static createTest() {
		return new PathNodeProvider();
	}

	public resolve(...paths: string[]): string {
		return path.resolve(...paths);
	}

	public join(...paths: string[]): string {
		return path.join(...paths);
	}

	public dirname(target: string): string {
		return path.dirname(target);
	}

	public basename(target: string): string {
		return path.basename(target);
	}

	public extname(target: string): string {
		return path.extname(target);
	}
}
