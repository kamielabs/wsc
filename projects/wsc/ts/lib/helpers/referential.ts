import {
	BaseReferential,
	Ecosystems,
	LanguageEcosystems,
	ProjectConceptIds,
	ProjectFeatures,
	ReferentialCheckTypes,
	ReferentialPatterns,
	Referentials,
	ReferentialScopes,
	RuleSeverities,
	WorkspaceFeatures
} from "@data";
import { isRecord, objectKeys } from "@helpers";
import type {
	ReferentialCheck,
	ReferentialCheckContext,
	ReferentialCheckKind,
	ReferentialCheckOn,
	ReferentialCheckResult,
	ReferentialEntriesResult,
	ReferentialEntry,
	ReferentialEntryFilters,
	ReferentialEntryOfType,
	ReferentialEntryType,
	ReferentialListId,
	ReferentialProblem,
	ReferentialTable,
	ReferentialTableFailure,
	ReferentialTableProblem,
	TextRef,
	WSCDeclarer,
	WSCRealResource
} from "@types";

/** The three forms of an entry name (@types ReferentialDirName, ReferentialKeyName): directory, file, key of a file. */
const DirNameForm = /^[A-Za-z0-9]+\.Dir$/;
const FileNameForm = /^[A-Za-z0-9]+$/;

/**
 * Reading the referential tables: their entries, their paths.
 * Pure, no business decision: the phases decide what to do with an entry.
 */
export class ReferentialHelpers {
	private constructor() { }

	/**
	 * The entries of every table, in table order, each with its declarer, its
	 * name and its explicit type. The only place that reads a name
	 * (`workspaceConfig.Dir`, `workspaceConfig`, `workspaceConfig#version`).
	 *
	 * A mistake in a table is refused here (@types ReferentialTableProblem), so
	 * that nothing has to be verified again afterwards.
	 */
	public static readEntries(tables: typeof Referentials): ReferentialEntriesResult {
		const entries: ReferentialEntry[] = [];
		const refuse = (entry: string, problem: ReferentialTableProblem): ReferentialTableFailure =>
			({ ok: false, event: "referentialTableInvalid", entry, problem });

		for (const declarer of objectKeys(tables)) {
			const table: ReferentialTable = tables[declarer];
			for (const [name, specs] of Object.entries(table)) {
				if (entries.some((entry) => entry.name === name)) return refuse(name, { kind: "nameDuplicate" });

				const read = ReferentialHelpers._readEntry(declarer, name, specs);
				if (!read.ok) return refuse(name, read.problem);

				const problem = ReferentialHelpers._checksProblem(read.entry);
				if (problem !== undefined) return refuse(name, problem);

				entries.push(read.entry);
			}
		}

		// Once every table is read: the file of a key may be declared by another table
		const files = new Set(ReferentialHelpers.getFilteredEntries(entries, { type: "file" }).map((entry) => entry.name));
		for (const key of ReferentialHelpers.getFilteredEntries(entries, { type: "key" })) {
			if (!files.has(key.file)) return refuse(key.name, { kind: "fileUnknown", file: key.file });
		}
		return { ok: true, entries };
	}

	/** One entry of a table: its type, read from its name, and what goes with it (path, or file and keys). */
	private static _readEntry(
		declarer: WSCDeclarer,
		name: string,
		specs: ReferentialTable[string]
	): { ok: true; entry: ReferentialEntry } | { ok: false; problem: ReferentialTableProblem } {
		const { path, ...common } = specs;

		const [file, ...keys] = name.split("#");
		if (file !== undefined && keys.length > 0) {
			if (!FileNameForm.test(file) || keys.includes("")) return { ok: false, problem: { kind: "nameInvalid" } };
			return { ok: true, entry: { ...common, declarer, name, type: "key", file, keys } };
		}

		const isDir = DirNameForm.test(name);
		if (!isDir && !FileNameForm.test(name)) return { ok: false, problem: { kind: "nameInvalid" } };
		if (path === undefined) return { ok: false, problem: { kind: "pathMissing" } };
		return { ok: true, entry: { ...common, declarer, name, type: isDir ? "dir" : "file", path } };
	}

	/** The checks of an entry: each kind once, and one that applies to its type (@data ReferentialCheckTypes). */
	private static _checksProblem(entry: ReferentialEntry): ReferentialTableProblem | undefined {
		const seen = new Set<ReferentialCheckKind>();
		for (const { kind } of entry.check) {
			if (seen.has(kind)) return { kind: "checkDuplicate", check: kind };
			seen.add(kind);

			const types: readonly ReferentialEntryType[] = ReferentialCheckTypes[kind];
			if (!types.includes(entry.type)) return { kind: "checkMisplaced", check: kind, type: entry.type };
		}
		return undefined;
	}

	/**
	 * The directories the code looks for, read from the table and its scopes (never written elsewhere):
	 * - workspace: the marker of the scope workspace (".ws", entry workspaceConfig.Dir),
	 * - project: the marker of the scope project (".pj", entry projectConfig.Dir),
	 * - projects: the base of the scope project ("projects", entry projects.Dir).
	 */
	public static markers(): { workspace: string; project: string; projects: string } {
		const dir = (path: string) => path.replace(/\/$/, "");
		const { base } = BaseReferential;
		return {
			workspace: dir(base[ReferentialScopes.workspace.marker].path),
			project: dir(base[ReferentialScopes.project.marker].path),
			projects: dir(base[ReferentialScopes.project.base.dir].path)
		};
	}

	/**
	 * The entries that match every given filter, in table order
	 * (@types ReferentialEntryFilters: one criterion per field, plus withKeys).
	 * The result is typed by `type`: `{ type: "file" }` gives file entries only.
	 * It does not look at the disk: what is checked, and whether a path must
	 * exist (whenAbsent), is in the entries it returns.
	 *
	 * Example, the model files of the scope project:
	 * `getFilteredEntries(entries, { declarer: "base", scope: "project", type: "file", withKeys: true })`.
	 */
	public static getFilteredEntries<Type extends ReferentialEntryType = ReferentialEntryType>(
		entries: readonly ReferentialEntry[],
		filters: ReferentialEntryFilters<Type> = {}
	): ReferentialEntryOfType<Type>[] {
		const filesWithKeys = new Set<string>();
		for (const entry of entries) {
			if (entry.type === "key") filesWithKeys.add(entry.file);
		}

		const { type } = filters;
		const types: readonly Type[] | undefined = type === undefined || Array.isArray(type) ? type : [type];
		const hasType = (entry: ReferentialEntry): entry is ReferentialEntryOfType<Type> =>
			types === undefined || types.some((wanted) => wanted === entry.type);

		return entries.filter((entry) =>
			(filters.declarer === undefined || entry.declarer === filters.declarer) &&
			(filters.scope === undefined || entry.scope === filters.scope) &&
			(filters.file === undefined || (entry.type === "key" && entry.file === filters.file)) &&
			(filters.managed === undefined || entry.managed === filters.managed) &&
			(filters.nature === undefined || entry.nature === filters.nature) &&
			(filters.whenAbsent === undefined || entry.whenAbsent === filters.whenAbsent) &&
			(filters.withKeys === undefined || (entry.type === "file" && filesWithKeys.has(entry.name)) === filters.withKeys)
		).filter(hasType);
	}

	/**
	 * The text of a mistake in a table (one per kind), rendered by the hook with tools.i18n.text.
	 */
	public static tableProblemText(problem: ReferentialTableProblem): TextRef {
		switch (problem.kind) {
			case "nameInvalid": return { key: "tableNameInvalid", values: {} };
			case "nameDuplicate": return { key: "tableNameDuplicate", values: {} };
			case "pathMissing": return { key: "tablePathMissing", values: {} };
			case "fileUnknown": return { key: "tableFileUnknown", values: { file: problem.file } };
			case "checkDuplicate": return { key: "tableCheckDuplicate", values: { check: problem.check } };
			case "checkMisplaced": return { key: "tableCheckMisplaced", values: { check: problem.check, type: problem.type } };
		}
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
			case "ruleCheckUnknown": return { key: "problemRuleCheckUnknown", values: { found: problem.found, rule: problem.rule, allowed: problem.allowed } };
			case "ruleNotOverridable": return { key: "problemRuleNotOverridable", values: { found: problem.found, rule: problem.rule } };
			case "tableIncomplete": return { key: "problemTableIncomplete", values: { detail: problem.detail } };
		}
	}

}

/**
 * The checks of the field "check": one method per kind (@types ReferentialCheck), nothing else.
 *
 * A helper, not a phase: it answers "does this value pass this check?" and why
 * not. The phase that calls it decides what a failure means:
 * - phase referential: the model files (exists, json, knownKeys) and their keys → the run stops,
 * - phase plan: directories and files (exists, sameContent) against the disk → a finding.
 */
export class ReferentialChecks {
	private constructor() { }

	/* -------------------------------------------------------------------------- */
	/* Directories and files                                                       */
	/* -------------------------------------------------------------------------- */

	/**
	 * exists: what the disk holds at the path is of the kind of the entry
	 * (never called on an absent path: absence is decided by whenAbsent).
	 */
	public static exists(type: "dir" | "file", onDisk: Extract<WSCRealResource, { found: true }>["kind"]): ReferentialCheckResult {
		const wanted = type === "dir" ? "directory" : "file";
		return onDisk === wanted ? { ok: true } : { ok: false, problem: { kind: "wrongKind", expected: type } };
	}

	/**
	 * json: a parsed JSON value is an object. Parsing itself is the JSONFile provider's.
	 */
	public static json(value: unknown): { ok: true; object: Readonly<Record<string, unknown>> } | Extract<ReferentialCheckResult, { ok: false }> {
		return isRecord(value) ? { ok: true, object: value } : { ok: false, problem: { kind: "notObject" } };
	}

	/** knownKeys: each first-level key of the object is declared by a key entry of this file (`known`). */
	public static knownKeys(object: Readonly<Record<string, unknown>>, known: readonly string[]): ReferentialCheckResult {
		const unknown = Object.keys(object).find((key) => !known.includes(key));
		return unknown === undefined ? { ok: true } : { ok: false, problem: { kind: "unknownKey", key: unknown } };
	}

	/* -------------------------------------------------------------------------- */
	/* Keys                                                                        */
	/* -------------------------------------------------------------------------- */

	/**
	 * Runs one check of a key entry on its value (present: absence is decided by whenAbsent before).
	 */
	public static key(check: ReferentialCheck, value: unknown, context: ReferentialCheckContext): ReferentialCheckResult {
		switch (check.kind) {
			case "equals": return ReferentialChecks.equals(value, check.value);
			case "equalsDirName": return ReferentialChecks.equalsDirName(value, context.dirName);
			case "pattern": return ReferentialChecks.pattern(value, check.pattern, check.on);
			case "memberOf": return ReferentialChecks.memberOf(value, check.list, check.on, context);
			case "unique": return ReferentialChecks.unique(value);
			case "ruleKnown": return ReferentialChecks.ruleKnown(value, context.entries);
			// The value is present
			case "exists":
				return { ok: true };
			// Checks of a file, refused on a key when the tables are read (ReferentialCheckTypes)
			case "json":
			case "knownKeys":
			case "sameContent":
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
	public static pattern(value: unknown, pattern: keyof typeof ReferentialPatterns, on: Exclude<ReferentialCheckOn, "keys" | "subValues">): ReferentialCheckResult {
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
	 * ruleKnown: each key of an object names a known entry (the rule), whose value
	 * is an object: each of its keys names a check of this entry, overridable.
	 * `{ "packageJson#scripts#lint": { "equals": "warning" } }`.
	 */
	public static ruleKnown(value: unknown, entries: readonly ReferentialEntry[]): ReferentialCheckResult {
		if (!isRecord(value)) return ReferentialChecks._wrongType(value, "object");
		for (const [rule, checks] of Object.entries(value)) {
			const entry = entries.find((candidate) => candidate.name === rule);
			if (entry === undefined) return { ok: false, problem: { kind: "ruleUnknown", found: rule } };
			if (!isRecord(checks)) return ReferentialChecks._wrongType(checks, "object");

			for (const kind of Object.keys(checks)) {
				const check = entry.check.find((candidate) => candidate.kind === kind);
				if (check === undefined) {
					return { ok: false, problem: { kind: "ruleCheckUnknown", found: kind, rule, allowed: entry.check.map((candidate) => candidate.kind).join(", ") } };
				}
				if (!check.overridable) return { ok: false, problem: { kind: "ruleNotOverridable", found: kind, rule } };
			}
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
			case "subValues": {
				if (!isRecord(value)) return ReferentialChecks._wrongType(value, "object");
				candidates = [];
				for (const object of Object.values(value)) {
					if (!isRecord(object)) return ReferentialChecks._wrongType(object, "object");
					candidates.push(...Object.values(object));
				}
				break;
			}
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
