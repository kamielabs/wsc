import type {
	GitIgnoreLine,
	VersionControlIgnoreCapability,
	VersionControlProvider
} from "@providers/VersionControl";
import type { ExclusionBlockText, ExclusionCoverage, ExclusionInspection, ExclusionIssue, ExclusionPattern, ExclusionRule, ExclusionSet, ExclusionSyncResult } from "@types";

/**
 * git implementation of VersionControlProvider.
 *
 * Ignore capability: `.gitignore` files.
 *
 * Supported pattern equivalences (single-segment patterns):
 * - trailing "/" ignored: `node_modules` == `node_modules/`
 * - leading "**\/" ignored: `**\/node_modules` == `node_modules`
 * A leading "/" anchors to the file directory and is NOT equivalent.
 */
export class GitProvider implements VersionControlProvider, VersionControlIgnoreCapability {
	public readonly name = "git";

	public readonly fileName = ".gitignore";

	private constructor() { }

	public static create() {
		return new GitProvider();
	}

	public static createTest() {
		return new GitProvider();
	}

	public get ignore(): VersionControlIgnoreCapability {
		return this;
	}

	public render(sets: readonly ExclusionSet[], block: ExclusionBlockText): string {
		return `${GitProvider._block(sets, block).join("\n")}\n`;
	}

	public sync(content: string, sets: readonly ExclusionSet[], block: ExclusionBlockText): ExclusionSyncResult {
		const lines = content === "" ? [] : content.replace(/\r?\n$/, "").split(/\r?\n/);
		const begin = GitProvider._begin(block);
		const end = GitProvider._end(block);
		const next = GitProvider._block(sets, block);
		const nextPatterns = GitProvider._patterns(next);

		const begins = lines.flatMap((line, index) => line.trimEnd() === begin ? [index] : []);
		const ends = lines.flatMap((line, index) => line.trimEnd() === end ? [index] : []);
		const first = begins[0];
		const last = ends[0];

		if (begins.length > 1) return { ok: false, reason: "markers.invalid", line: (begins[1] ?? 0) + 1 };
		if (ends.length > 1) return { ok: false, reason: "markers.invalid", line: (ends[1] ?? 0) + 1 };
		if ((first === undefined) !== (last === undefined)) {
			return { ok: false, reason: "markers.invalid", line: (first ?? last ?? 0) + 1 };
		}

		let output: string[];
		let previous: string[];

		if (first !== undefined && last !== undefined) {
			if (last < first) return { ok: false, reason: "markers.invalid", line: last + 1 };
			previous = GitProvider._patterns(lines.slice(first + 1, last));
			output = [...lines.slice(0, first), ...next, ...lines.slice(last + 1)];
		} else {
			// Migration: the block takes over the lines WSC wrote before blocks existed.
			const nextNormalized = new Set(nextPatterns.map((pattern) => GitProvider._normalize(pattern)));
			const comments = new Set([
				...block.legacyHeaders.map((header) => `# ${header}`),
				...sets.map((set) => `# ${set.title}`)
			]);
			previous = [];
			const rest = lines.filter((line) => {
				const text = line.trimEnd();
				if (comments.has(text)) return false;
				if (text !== "" && !text.startsWith("#") && !text.startsWith("!") && nextNormalized.has(GitProvider._normalize(text))) {
					previous.push(text);
					return false;
				}
				return true;
			});
			output = [...next, "", ...GitProvider._compact(rest)];
		}

		while (output.length > 0 && output[output.length - 1]?.trim() === "") output.pop();
		const previousNormalized = new Set(previous.map((pattern) => GitProvider._normalize(pattern)));
		const nextNormalized = new Set(nextPatterns.map((pattern) => GitProvider._normalize(pattern)));

		return {
			ok: true,
			content: `${output.join("\n")}\n`,
			added: nextPatterns.filter((pattern) => !previousNormalized.has(GitProvider._normalize(pattern))),
			removed: previous.filter((pattern) => !nextNormalized.has(GitProvider._normalize(pattern)))
		};
	}

	/**
	 * The WSC block: begin marker, header, one section per set, end marker.
	 */
	private static _block(sets: readonly ExclusionSet[], block: ExclusionBlockText): string[] {
		const sections = sets.flatMap((set) => [
			"",
			`# ${set.title}`,
			...set.required.map((rule) => GitProvider._pattern(rule)),
			...set.recommended.map((pattern) => GitProvider._pattern(pattern))
		]);

		return [GitProvider._begin(block), `# ${block.header}`, ...sections, GitProvider._end(block)];
	}

	private static _begin(block: ExclusionBlockText): string {
		return `# >>> ${block.label} >>>`;
	}

	private static _end(block: ExclusionBlockText): string {
		return `# <<< ${block.label} <<<`;
	}

	/**
	 * Pattern lines (not blank, not comments) as written.
	 */
	private static _patterns(lines: readonly string[]): string[] {
		return lines.map((line) => line.trimEnd()).filter((line) => line !== "" && !line.startsWith("#"));
	}

	/**
	 * Removes leading blank lines and collapses consecutive blank lines.
	 */
	private static _compact(lines: readonly string[]): string[] {
		const compacted: string[] = [];
		for (const line of lines) {
			const blank = line.trim() === "";
			if (blank && (compacted.length === 0 || compacted[compacted.length - 1]?.trim() === "")) continue;
			compacted.push(line);
		}
		return compacted;
	}

	public check(content: string, rules: readonly ExclusionRule[]): ExclusionIssue[] {
		const lines = GitProvider._parse(content);
		const issues: ExclusionIssue[] = [];

		for (const rule of rules) {
			const coverage = GitProvider._cover(lines, rule);
			if (coverage.state === "ok") continue;
			issues.push(coverage.state === "missing"
				? { rule, kind: "missing" }
				: { rule, kind: "reincluded", line: coverage.line });
		}

		return issues;
	}

	public inspect(content: string, patterns: readonly ExclusionPattern[]): ExclusionInspection {
		const lines = GitProvider._parse(content);
		const expected = new Set(patterns.map((pattern) => GitProvider._normalize(GitProvider._pattern(pattern))));

		return {
			coverage: patterns.map((pattern) => GitProvider._cover(lines, pattern)),
			lines: lines.map((line) => ({
				line: line.number,
				text: line.text,
				known: !line.negated && expected.has(line.pattern)
			}))
		};
	}

	/**
	 * Lines are applied in order, like git does: a later `!` line
	 * re-includes, a later positive line ignores again.
	 */
	private static _cover(lines: readonly GitIgnoreLine[], pattern: ExclusionPattern): ExclusionCoverage {
		const expected = GitProvider._normalize(GitProvider._pattern(pattern));
		const matcher = GitProvider._toRegExp(expected);
		let ignoredAt: number | undefined;
		let reincludedAt: number | undefined;

		for (const line of lines) {
			if (!line.negated && line.pattern === expected) {
				ignoredAt = line.number;
				reincludedAt = undefined;
			} else if (
				line.negated
				&& ignoredAt !== undefined
				&& (line.pattern === expected || (!GitProvider._hasGlob(line.pattern) && matcher.test(line.pattern)))
			) {
				ignoredAt = undefined;
				reincludedAt = line.number;
			}
		}

		if (ignoredAt !== undefined) return { state: "ok", line: ignoredAt };
		return reincludedAt === undefined ? { state: "missing" } : { state: "reincluded", line: reincludedAt };
	}

	/**
	 * Neutral pattern to git syntax: directories end with "/".
	 */
	private static _pattern(pattern: ExclusionPattern): string {
		return pattern.directory ? `${pattern.name}/` : pattern.name;
	}

	private static _parse(content: string): GitIgnoreLine[] {
		const parsed: GitIgnoreLine[] = [];

		content.split(/\r?\n/).forEach((raw, index) => {
			const text = raw.trimEnd();
			if (text === "" || text.startsWith("#")) return;

			const negated = text.startsWith("!");
			const body = negated ? text.slice(1) : text;
			// "\#" and "\!" escape a literal leading character.
			const unescaped = body.startsWith("\\#") || body.startsWith("\\!") ? body.slice(1) : body;

			parsed.push({
				number: index + 1,
				text,
				negated,
				pattern: GitProvider._normalize(unescaped)
			});
		});

		return parsed;
	}

	private static _normalize(pattern: string): string {
		let normalized = pattern.trim();
		while (normalized.startsWith("**/")) normalized = normalized.slice(3);
		while (normalized.length > 1 && normalized.endsWith("/")) normalized = normalized.slice(0, -1);
		return normalized;
	}

	private static _hasGlob(pattern: string): boolean {
		return /[*?[]/.test(pattern);
	}

	/**
	 * Single-segment glob ("*", "?") to RegExp. "[...]" is matched literally.
	 */
	private static _toRegExp(pattern: string): RegExp {
		const source = [...pattern].map((char) => {
			if (char === "*") return "[^/]*";
			if (char === "?") return "[^/]";
			return char.replace(/[.+^${}()|[\]\\]/g, "\\$&");
		}).join("");

		return new RegExp(`^${source}$`);
	}
}
