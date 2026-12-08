import { WSCTarget } from "@types";
import { existsSync } from "fs";

export class TargetManager {
	private constructor() {

	}

	public static create() {
		return new TargetManager();
	}

	public get(currentPath: string, global: boolean = false, auto: boolean = true, forceTarget?: string): WSCTarget | never {
		if (auto === true && (global === true || forceTarget !== undefined)) {
			throw new Error("TargetManager.get(): auto mode cannot accept global or forceTarget overriding options");
		}
		if (global === true && forceTarget !== undefined) {
			throw new Error("TargetManager.get(): global boolean and forceTarget string can't be setup together");
		}

		if (auto) {
			if (existsSync(currentPath + "/.ws")) {
				return {
					target: "[workspace]",
					path: currentPath
				}
			}

			if (existsSync(currentPath + "/.pj")) {
				return {
					target: "[project]",
					path: currentPath
				}
			}

			return {
				target: "[global]",
				path: undefined
			}
		}

		if (forceTarget) {
			if (existsSync(forceTarget + "/.ws")) {
				return {
					target: "[workspace]",
					path: forceTarget
				}
			}
			if (existsSync(forceTarget + "/.pj")) {
				return {
					target: "[project]",
					path: forceTarget
				}
			}
			throw new Error(`TargetManager.get(): Unvalid Forced Target: ${forceTarget}`)
		}

		return {
			target: "[global]",
			path: undefined
		}
	}
}
