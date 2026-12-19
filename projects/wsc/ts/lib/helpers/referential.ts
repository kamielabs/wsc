import {
	BaseReferential,
	Ecosystems,
	LanguageEcosystems,
	ProjectConceptIds,
	ProjectFeatures,
	ReferentialPatterns,
	ReferentialTables,
	RuleSeverities,
	WorkspaceFeatures
} from "@data";
import { isRecord } from "@helpers";
import type {
	ReferentialCheck,
	ReferentialCheckContext,
	ReferentialCheckOn,
	ReferentialCheckResult,
	ReferentialLine,
	ReferentialListId,
	ReferentialPath,
	ReferentialPathParts,
	ReferentialProblem,
	ReferentialTable,
	TextRef,
	WSCRealResource
} from "@types";

/**
 * Reading a referential table: its lines, its paths.
 * Pure, no business decision: the phases decide what to do with a line.
 */
export class ReferentialHelpers {
	private constructor() { }

	/**
	 * The lines of a table, in table order, each with its name.
	 */
	public static lines(table: ReferentialTable): ReferentialLine[] {
		return Object.entries(table.lines).map(([name, spec]) => ({ name, ...spec }));
	}

	/**
	 * Splits a path of the table:
	 * "<root>/.ws/wsc.json#name" → { scope: "workspace", relative: ".ws/wsc.json", key: "name" },
	 * "<project>/.pj/" → { scope: "project", relative: ".pj/", key: "" }.
	 */
	public static parse(path: ReferentialPath): ReferentialPathParts {
		const workspace = "<root>/";
		const scope = path.startsWith(workspace) ? "workspace" : "project";
		const rest = path.slice(scope === "workspace" ? workspace.length : "<project>/".length);
		const hash = rest.indexOf("#");
		return hash === -1
			? { scope, relative: rest, key: "" }
			: { scope, relative: rest.slice(0, hash), key: rest.slice(hash + 1) };
	}

	/**
	 * The directories the code looks for, read from the base table (never written elsewhere):
	 * - workspace: the workspace marker (".ws", line workspaceConfigDir),
	 * - project: the project marker (".pj", line projectConfigDir),
	 * - projects: the projects directory ("projects", line projectsDir).
	 */
	public static markers(): { workspace: string; project: string; projects: string } {
		const dir = (path: ReferentialPath) => ReferentialHelpers.parse(path).relative.replace(/\/$/, "");
		return {
			workspace: dir(BaseReferential.lines.workspaceConfigDir.path),
			project: dir(BaseReferential.lines.projectConfigDir.path),
			projects: dir(BaseReferential.lines.projectsDir.path)
		};
	}

	/**
	 * The text of a problem (one per kind), rendered by the hook with tools.i18n.text.
	 */
	public static problemText(problem: ReferentialProblem): TextRef {
		switch (problem.kind) {
			case "absent": return { key: "problemAbsent", values: {} };
			case "wrongKind": return { key: "problemWrongKind", values: { expected: problem.expected === "dir" ? "directory" : "file" } };
			case "invalidJson": return { key: "problemInvalidJson", values: {} };
			case "notObject": return { key: "problemNotObject", values: {} };
			case "unknownKey": return { key: "problemUnknownKey", values: { key: problem.key } };
			case "wrongType": return { key: "problemWrongType", values: { found: problem.found, expected: problem.expected } };
			case "notEqual": return { key: "problemNotEqual", values: { found: problem.found, expected: problem.expected } };
			case "notDirName": return { key: "problemNotDirName", values: { found: problem.found, expected: problem.expected } };
			case "patternMismatch": return { key: "problemPatternMismatch", values: { found: problem.found, pattern: problem.pattern } };
			case "notMember": return { key: "problemNotMember", values: { found: problem.found, list: problem.list, allowed: problem.allowed } };
			case "duplicate": return { key: "problemDuplicate", values: { found: problem.found } };
			case "ruleUnknown": return { key: "problemRuleUnknown", values: { found: problem.found } };
			case "ruleNotOverridable": return { key: "problemRuleNotOverridable", values: { found: problem.found } };
			case "tableIncomplete": return { key: "problemTableIncomplete", values: { detail: problem.detail } };
		}
	}

	/**
	 * The prop lines of a file line (same scope, same file), in table order:
	 * the keys this file may hold.
	 */
	public static propsOf(table: ReferentialTable, fileLine: ReferentialLine): ReferentialLine[] {
		const file = ReferentialHelpers.parse(fileLine.path);
		return ReferentialHelpers.lines(table).filter((line) => {
			if (line.type !== "prop") return false;
			const prop = ReferentialHelpers.parse(line.path);
			return prop.scope === file.scope && prop.relative === file.relative;
		});
	}
}

/**
 * The checks of the column "check": one method per kind (@types ReferentialCheck), nothing else.
 *
 * A helper, not a phase: it answers "does this value pass this check?" and why
 * not. The phase that calls it decides what a failure means:
 * - phase referential: prop lines and file lines (json) on the model files → the run stops,
 * - phase plan: dir and file lines (exists) against the disk → a finding.
 */
export class ReferentialChecks {
	private constructor() { }

	/* -------------------------------------------------------------------------- */
	/* Dir and file lines                                                          */
	/* -------------------------------------------------------------------------- */

	/**
	 * exists: what the disk holds at the path is of the kind of the line
	 * (never called on an absent path: absence is decided by whenAbsent).
	 */
	public static exists(type: "dir" | "file", onDisk: Extract<WSCRealResource, { found: true }>["kind"]): ReferentialCheckResult {
		const wanted = type === "dir" ? "directory" : "file";
		return onDisk === wanted ? { ok: true } : { ok: false, problem: { kind: "wrongKind", expected: type } };
	}

	/**
	 * json: a parsed JSON value is an object, and each of its keys is declared
	 * by a prop line of this file (`keys`). Parsing itself is the JSONFile provider's.
	 */
	public static json(value: unknown, keys: readonly string[]): ReferentialCheckResult {
		if (!isRecord(value)) return { ok: false, problem: { kind: "notObject" } };
		const unknown = Object.keys(value).find((key) => !keys.includes(key));
		return unknown === undefined ? { ok: true } : { ok: false, problem: { kind: "unknownKey", key: unknown } };
	}

	/* -------------------------------------------------------------------------- */
	/* Prop lines                                                                  */
	/* -------------------------------------------------------------------------- */

	/**
	 * Runs one check of a prop line on its value (present: absence is decided by whenAbsent before).
	 */
	public static prop(check: ReferentialCheck, value: unknown, context: ReferentialCheckContext): ReferentialCheckResult {
		switch (check.kind) {
			case "equals": return ReferentialChecks.equals(value, check.value);
			case "equalsDirName": return ReferentialChecks.equalsDirName(value, context.dirName);
			case "pattern": return ReferentialChecks.pattern(value, check.pattern, check.on);
			case "memberOf": return ReferentialChecks.memberOf(value, check.list, check.on, context);
			case "unique": return ReferentialChecks.unique(value);
			case "ruleKnown": return ReferentialChecks.ruleKnown(value);
			// exists and json are checks of dir and file lines, never of a prop
			case "exists":
			case "json":
				return { ok: true };
		}
	}

	/** equals: exactly `expected`. */
	public static equals(value: unknown, expected: string | number): ReferentialCheckResult {
		return value === expected
			? { ok: true }
			: { ok: false, problem: { kind: "notEqual", found: ReferentialChecks._show(value), expected: String(expected) } };
	}

	/** equalsDirName: a text equal to the name of the directory holding the marker. */
	public static equalsDirName(value: unknown, dirName: string): ReferentialCheckResult {
		if (typeof value !== "string") return ReferentialChecks._wrongType(value, "text");
		return value === dirName ? { ok: true } : { ok: false, problem: { kind: "notDirName", found: value, expected: dirName } };
	}

	/** pattern: the value (or each item, or each value of an object) matches the declared pattern. */
	public static pattern(value: unknown, pattern: keyof typeof ReferentialPatterns, on: Exclude<ReferentialCheckOn, "keys">): ReferentialCheckResult {
		const texts = ReferentialChecks._texts(value, on);
		if (!texts.ok) return texts;
		const failing = texts.texts.find((text) => !ReferentialPatterns[pattern].test(text));
		return failing === undefined ? { ok: true } : { ok: false, problem: { kind: "patternMismatch", found: failing, pattern } };
	}

	/** memberOf: the value (or each item, key or value) is in the declared list. */
	public static memberOf(value: unknown, list: ReferentialListId, on: ReferentialCheckOn, context: ReferentialCheckContext): ReferentialCheckResult {
		const texts = ReferentialChecks._texts(value, on);
		if (!texts.ok) return texts;
		const allowed = ReferentialChecks._list(list, context);
		const failing = texts.texts.find((text) => !allowed.includes(text));
		return failing === undefined
			? { ok: true }
			: { ok: false, problem: { kind: "notMember", found: failing, list, allowed: allowed.length === 0 ? "none" : allowed.join(", ") } };
	}

	/** unique: a list without duplicates. */
	public static unique(value: unknown): ReferentialCheckResult {
		if (!Array.isArray(value)) return ReferentialChecks._wrongType(value, "list");
		const duplicate = value.find((item, index) => value.indexOf(item) !== index);
		return duplicate === undefined ? { ok: true } : { ok: false, problem: { kind: "duplicate", found: ReferentialChecks._show(duplicate) } };
	}

	/**
	 * ruleKnown: each key of an object names a line of a known table
	 * (@data ReferentialTables), and that line is overridable.
	 */
	public static ruleKnown(value: unknown): ReferentialCheckResult {
		if (!isRecord(value)) return ReferentialChecks._wrongType(value, "object");
		const lines = ReferentialTables.flatMap((table) => ReferentialHelpers.lines(table));
		for (const rule of Object.keys(value)) {
			const line = lines.find((candidate) => candidate.name === rule);
			if (line === undefined) return { ok: false, problem: { kind: "ruleUnknown", found: rule } };
			if (!line.overridable) return { ok: false, problem: { kind: "ruleNotOverridable", found: rule } };
		}
		return { ok: true };
	}

	/* -------------------------------------------------------------------------- */
	/* Inside the checks                                                           */
	/* -------------------------------------------------------------------------- */

	/**
	 * The texts a check looks at (`on`), or wrongType when the value has not
	 * the shape `on` needs, or holds something else than texts.
	 */
	private static _texts(value: unknown, on: ReferentialCheckOn): { ok: true; texts: string[] } | Extract<ReferentialCheckResult, { ok: false }> {
		let candidates: unknown[];
		switch (on) {
			case "value":
				candidates = [value];
				break;
			case "items":
				if (!Array.isArray(value)) return ReferentialChecks._wrongType(value, "list");
				candidates = value;
				break;
			case "keys":
				if (!isRecord(value)) return ReferentialChecks._wrongType(value, "object");
				candidates = Object.keys(value);
				break;
			case "values":
				if (!isRecord(value)) return ReferentialChecks._wrongType(value, "object");
				candidates = Object.values(value);
				break;
		}

		const texts: string[] = [];
		for (const candidate of candidates) {
			if (typeof candidate !== "string") return ReferentialChecks._wrongType(candidate, "text");
			texts.push(candidate);
		}
		return { ok: true, texts };
	}

	/**
	 * The values of a declared list (@data). ecosystemLanguages: the languages
	 * of the ecosystem read in the same file (none when it is not one).
	 */
	private static _list(list: ReferentialListId, context: ReferentialCheckContext): readonly string[] {
		switch (list) {
			case "workspaceFeatures": return WorkspaceFeatures;
			case "projectFeatures": return ProjectFeatures;
			case "ecosystems": return Ecosystems;
			case "projectConcepts": return ProjectConceptIds;
			case "ruleSeverities": return RuleSeverities;
			case "ecosystemLanguages": {
				const ecosystem = context.file["ecosystem"];
				return Object.entries(LanguageEcosystems)
					.filter(([, owner]) => owner === ecosystem)
					.map(([language]) => language);
			}
		}
	}

	private static _wrongType(value: unknown, expected: "text" | "list" | "object"): Extract<ReferentialCheckResult, { ok: false }> {
		return { ok: false, problem: { kind: "wrongType", found: ReferentialChecks._show(value), expected } };
	}

	/** A value as the dev wrote it (JSON), for the messages. */
	private static _show(value: unknown): string {
		return value === undefined ? "nothing" : JSON.stringify(value);
	}
}
