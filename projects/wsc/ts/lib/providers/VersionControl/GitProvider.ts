import type {
	GitIgnoreLine,
	VersionControlIgnoreCapability,
	VersionControlProvider
} from "@providers/VersionControl";
import type { ExclusionCoverage, ExclusionInspection, ExclusionIssue, ExclusionPattern, ExclusionRule, ExclusionSet } from "@types";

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

	public render(sets: readonly ExclusionSet[], header: string): string {
		const blocks = sets.map((set) => [
			`# ${set.title}`,
			...set.required.map((rule) => GitProvider._pattern(rule)),
			...set.recommended.map((pattern) => GitProvider._pattern(pattern))
		].join("\n"));

		return [`# ${header}`, "", blocks.join("\n\n"), ""].join("\n");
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
