import fs from "node:fs";
import path from "node:path";

import type { FsProvider } from "@providers/FS";

/**
 * Default Node.js implementation of FsProvider.
 */
export class FsNodeProvider implements FsProvider {
	private constructor() { }

	public static create() {
		return new FsNodeProvider();
	}

	public static createTest() {
		return new FsNodeProvider();
	}


	public exists(target: string): boolean {
		return fs.existsSync(target);
	}

	public readText(target: string): string {
		return fs.readFileSync(target, "utf8");
	}

	public writeText(target: string, content: string): void {
		fs.writeFileSync(target, content, "utf8");
	}

	public appendText(target: string, content: string): void {
		fs.appendFileSync(target, content, "utf8");
	}

	public ensureDir(target: string): void {
		fs.mkdirSync(path.resolve(target), {
			recursive: true,
		});
	}

	public isDirectory(target: string): boolean {
		return fs.existsSync(target) && fs.statSync(target).isDirectory();
	}

	public readDir(target: string): string[] {
		return fs.readdirSync(target);
	}

	public setMode(target: string, mode: number): void {
		fs.chmodSync(target, mode);
	}

}
