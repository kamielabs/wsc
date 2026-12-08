export type WSCTargetType = "[auto]" | "[global]" | "[workspace]" | "[project]";

export type WSCTargetPath = string | undefined;

export type WSCTarget = {
	target: WSCTargetType;
	path?: WSCTargetPath;
}
