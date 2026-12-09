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

	public relative(from: string, to: string): string {
		return path.relative(from, to);
	}

	public isAbsolute(target: string): boolean {
		return path.isAbsolute(target);
	}

	public contains(root: string, target: string): boolean {
		const relative = path.relative(path.resolve(root), path.resolve(target));
		return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
	}

	public segments(target: string): string[] {
		return target.split(path.sep).filter((segment) => segment !== "");
	}

	public toPortable(target: string): string {
		return target.split(path.sep).join("/");
	}
}
