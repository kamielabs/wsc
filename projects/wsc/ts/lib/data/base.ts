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
