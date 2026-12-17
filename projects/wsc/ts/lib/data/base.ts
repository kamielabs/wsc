import type { WSCBaseResource } from "@types";

/**
 * Resources of the WSC base: what every workspace has, owned by WSC itself.
 * Paths are relative to the workspace root, "/" separated, directories end with "/".
 *
 * | path           | kind      | nature | whenAbsent | content                                      |
 * | -------------- | --------- | ------ | ---------- | -------------------------------------------- |
 * | .ws/           | directory | config | missing    |                                              |
 * | .ws/wsc.json   | file      | config | missing    | wsc: serialized from the referential         |
 * | .ws/rules.json | file      | config | empty      | dev: rule overrides, read by the referential |
 * | .ws/.state/    | directory | local  | empty      |                                              |
 *
 * - .ws/           the workspace marker,
 * - .ws/wsc.json   the workspace referential file, WSC writes it whole,
 * - .ws/rules.json rule overrides of the dev; absent = no override, so ws init does not write it,
 * - .ws/.state/    local WSC runtime state (lock), machine specific: never in a fresh clone,
 *                  so absent = empty; created when something needs it (the lock, later).
 */
export const BaseResources: readonly WSCBaseResource[] = [
	{ path: ".ws/", kind: "directory", nature: "config", whenAbsent: "missing" },
	{ path: ".ws/wsc.json", kind: "file", nature: "config", whenAbsent: "missing", content: { owner: "wsc", source: "workspaceConfig" } },
	{ path: ".ws/rules.json", kind: "file", nature: "config", whenAbsent: "empty", content: { owner: "dev" } },
	{ path: ".ws/.state/", kind: "directory", nature: "local", whenAbsent: "empty" }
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
