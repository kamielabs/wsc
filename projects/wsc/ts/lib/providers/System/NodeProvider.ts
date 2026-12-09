import { homedir } from "node:os";

import type { SystemProvider } from "@providers/System";

/**
 * Default Node.js implementation of SystemProvider.
 */
export class SystemNodeProvider implements SystemProvider {

	private constructor() { }

	public static create() {
		return new SystemNodeProvider();
	}

	public static createTest() {
		return new SystemNodeProvider();
	}

	public homeDir(): string {
		return homedir();
	}
}
