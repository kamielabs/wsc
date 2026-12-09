import { GitignoreManagerContext } from "@contexts";
import { GitignoreIssue, GitignoreReport, GitignoreRule, GitignoreSection } from "@types";

/**
 * Header line of every file WSC creates and keeps an eye on.
 */
export const ManagedFileHeader = "# MANAGED_FILE: WSC — check with \"wsc workspaces check\"";

/**
 * Renders and checks `.gitignore` files.
 *
 * WSC is the guarantor of the rules it requires, not the owner of the file:
 * any other line is left alone and never reported.
 *
 * Supported pattern equivalences (for single-segment patterns):
 * - trailing "/" ignored: `node_modules` == `node_modules/`
 * - leading "**\/" ignored: `**\/node_modules` == `node_modules`
 * A leading "/" anchors to the file directory and is NOT equivalent.
 */
export class GitignoreManager {
	private constructor(
		private readonly _ctx: GitignoreManagerContext
	) { }

	public static create(ctx: GitignoreManagerContext) {
		return new GitignoreManager(ctx);
	}

	public static createTest(ctx: GitignoreManagerContext) {
		return new GitignoreManager(ctx);
	}

	/**
	 * Renders a new `.gitignore` from sections (header, then one block per section).
	 */
	public render(sections: readonly GitignoreSection[]): string {
		const blocks = sections.map((section) => [
			`# ${section.title}`,
			...section.required.map((rule) => rule.pattern),
			...section.recommended
		].join("\n"));

		return [ManagedFileHeader, "", blocks.join("\n\n"), ""].join("\n");
	}

	/**
	 * Writes a new `.gitignore` file. Overwrites: callers create only.
	 */
	public write(file: string, sections: readonly GitignoreSection[]): void {
		this._ctx.providers.fs.writeText(file, this.render(sections));
	}

	/**
	 * Checks that every required rule of the sections is applied by the file.
	 * A missing file is reported with every rule missing.
	 */
	public check(file: string, sections: readonly GitignoreSection[]): GitignoreReport {
		const { fs } = this._ctx.providers;
		const exists = fs.exists(file);
		const content = exists ? fs.readText(file) : "";
		const rules = sections.flatMap((section) => section.required);

		return {
			file,
			exists,
			issues: this.checkContent(content, rules)
		};
	}

	/**
	 * Pure check on a `.gitignore` content.
	 *
	 * Lines are applied in order, like git does: a later `!` line
	 * re-includes, a later positive line ignores again.
	 */
	public checkContent(content: string, rules: readonly GitignoreRule[]): GitignoreIssue[] {
		const lines = GitignoreManager._parse(content);
		const issues: GitignoreIssue[] = [];

		for (const rule of rules) {
			const expected = GitignoreManager._normalize(rule.pattern);
			const matcher = GitignoreManager._toRegExp(expected);
			let ignored = false;
			let negatedAt: number | undefined;

			for (const line of lines) {
				if (!line.negated && line.pattern === expected) {
					ignored = true;
					negatedAt = undefined;
				} else if (
					line.negated
					&& ignored
					&& (line.pattern === expected || (!GitignoreManager._hasGlob(line.pattern) && matcher.test(line.pattern)))
				) {
					ignored = false;
					negatedAt = line.number;
				}
			}

			if (ignored) continue;

			issues.push(negatedAt === undefined
				? { rule, kind: "missing" }
				: { rule, kind: "negated", line: negatedAt });
		}

		return issues;
	}

	private static _parse(content: string): { number: number; negated: boolean; pattern: string }[] {
		const parsed: { number: number; negated: boolean; pattern: string }[] = [];

		content.split(/\r?\n/).forEach((raw, index) => {
			const text = raw.trimEnd();
			if (text === "" || text.startsWith("#")) return;

			const negated = text.startsWith("!");
			const body = negated ? text.slice(1) : text;
			// "\#" and "\!" escape a literal leading character.
			const unescaped = body.startsWith("\\#") || body.startsWith("\\!") ? body.slice(1) : body;

			parsed.push({
				number: index + 1,
				negated,
				pattern: GitignoreManager._normalize(unescaped)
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
