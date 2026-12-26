import type { TextRef } from "@types";

/**
 * One row of `config show` on a workspace or a project: a key of the
 * referential, its value, and where the value comes from (provenance).
 *
 * - key: the JSON path in its file ("name", "features", "concepts.project.distribution",
 *   "rules.severities[<rule id>].<check>": the rule id is an entry name, in brackets), or "projects" / "unmanaged" for the projects directory,
 * - value: the values, as written ([] = none),
 * - source: the file (relative to the workspace root), or the default it comes from.
 *
 * Example, `wsc -w config show` on a workspace "demo" with one project "app":
 *
 * | Key      | Value | Source                                          |
 * | -------- | ----- | ----------------------------------------------- |
 * | name     | demo  | .ws/wsc.json                                    |
 * | features | none  | .ws/wsc.json                                    |
 * | rules    | none  | .ws/rules.json (absent, counts as empty)        |
 * | projects | app   | projects/ (sub-directories holding .pj/)        |
 */
export type ConfigRow = {
	key: string;
	value: readonly string[];
	source: TextRef;
};
