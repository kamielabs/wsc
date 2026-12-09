import type { WSCTarget } from "@types";

/**
 * Workspace root a target belongs to: the workspace itself,
 * or the enclosing workspace of a project. Undefined for [global].
 */
export const targetWorkspace = (target: WSCTarget): string | undefined => {
	switch (target.target) {
		case "[workspace]": return target.workspace;
		case "[project]": return target.workspace;
		case "[global]": return undefined;
	}
};
