import fs from "node:fs";
import path from "node:path";

import type { FsProvider, FsWriteResult } from "@providers/FS";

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

	public createDirectory(target: string): FsWriteResult {
		try {
			fs.mkdirSync(target);
			return { ok: true };
		} catch (error: unknown) {
			return this._failure(error);
		}
	}

	public createFile(target: string, content: string): FsWriteResult {
		try {
			fs.writeFileSync(target, content, { encoding: "utf8", flag: "wx" });
			return { ok: true };
		} catch (error: unknown) {
			return this._failure(error);
		}
	}

	public writeFile(target: string, content: string): FsWriteResult {
		try {
			fs.writeFileSync(target, content, "utf8");
			return { ok: true };
		} catch (error: unknown) {
			return this._failure(error);
		}
	}

	private _failure(error: unknown): FsWriteResult {
		const code = typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
		const detail = error instanceof Error ? error.message : String(error);
		return { ok: false, reason: code === "EEXIST" ? "exists" : "failed", detail };
	}

}
