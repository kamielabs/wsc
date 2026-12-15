import type { WSCBaseResource } from "@types";

/**
 * Resources of the WSC base: what every workspace has, owned by WSC itself.
 * Paths are relative to the workspace root, "/" separated, directories end with "/".
 *
 * - .ws/          the workspace marker (config nature: versioned)
 * - .ws/wsc.json  the workspace referential file, written from the referential
 * - .ws/.state/   local WSC runtime state (lock), machine specific (local nature)
 */
export const BaseResources: readonly WSCBaseResource[] = [
	{ path: ".ws/", kind: "directory", nature: "config" },
	{ path: ".ws/wsc.json", kind: "file", nature: "config", content: "workspaceConfig" },
	{ path: ".ws/.state/", kind: "directory", nature: "local" }
];

/**
 * Parent of the users home directories: only the current user's one is allowed.
 */
export const UsersHomeRoot = "/home";

/**
 * System paths where a workspace can never be created
 * ("/" itself only; every other one with its sub-directories).
 */
export const ForbiddenPaths = [
	"/",
	"/usr",
	"/etc",
	"/opt",
	"/bin",
	"/sbin",
	"/lib",
	"/lib64",
	"/var",
	"/boot",
	"/dev",
	"/proc",
	"/sys",
	"/run",
	"/tmp"
] as const;
