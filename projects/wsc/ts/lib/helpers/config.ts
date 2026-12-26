import { ReferentialHelpers } from "@helpers";
import type { ConfigRow, GlobalConfigEntries, WSCReferential, WSCReferentialProject, WSCRuleOverrides } from "@types";

type DeclaredOption = { readonly env: string; readonly default: string | number | boolean };
type DeclaredOptions = Readonly<Record<string, DeclaredOption>>;
// Module globals (help, version...) declare no environment variable.
type DeclaredGlobal = { readonly env?: string; readonly default: string | number | boolean };

/**
 * Lists the settings of the global configuration file:
 * the active stage options, then every global option.
 */
export const globalConfigEntries = (
	stageOptions: DeclaredOptions,
	globals: Readonly<Record<string, Readonly<Record<string, DeclaredGlobal>>>>,
): GlobalConfigEntries => {
	const entries: GlobalConfigEntries = [];

	for (const [name, option] of Object.entries(stageOptions)) {
		entries.push({ source: "stage", key: name, name, env: option.env, default: option.default });
	}

	for (const [group, options] of Object.entries(globals)) {
		for (const [name, option] of Object.entries(options)) {
			if (option.env === undefined) continue;
			entries.push({ source: "globals", key: `${group}.${name}`, name, group, env: option.env, default: option.default });
		}
	}

	return entries;
};

/**
 * Helpers of the config actions.
 *
 * `config show` on a workspace or a project: the referential as rows
 * (key, value, source). Pure: what to show and where it comes from; the
 * action renders the texts (i18n) and the table.
 */
export class ConfigHelpers {
	private constructor() { }

	/**
	 * The workspace: .ws/wsc.json keys, .ws/rules.json overrides, the projects.
	 */
	public static workspaceRows(referential: WSCReferential): ConfigRow[] {
		const file = ConfigHelpers._relative(referential, referential.workspace.file);
		const config = referential.workspace.config;
		const rows: ConfigRow[] = [
			{ key: "name", value: [config.name], source: { key: "configSourceFile", values: { file } } },
			{ key: "features", value: config.features, source: { key: "configSourceFile", values: { file } } },
			...ConfigHelpers._rulesRows(referential, referential.workspace.rules),
			{
				key: "projects",
				value: referential.projects.map((project) => project.name),
				source: { key: "configSourceProjects", values: { dir: ReferentialHelpers.markers().projects, marker: ReferentialHelpers.markers().project } }
			}
		];

		if (referential.unmanaged.length > 0) {
			rows.push({
				key: "unmanaged",
				value: referential.unmanaged.map((dir) => ConfigHelpers._relative(referential, dir)),
				source: { key: "configSourceUnmanaged", values: { dir: ReferentialHelpers.markers().projects, marker: ReferentialHelpers.markers().project } }
			});
		}
		return rows;
	}

	/**
	 * A project: .pj/project.json keys, each concept with its source
	 * (default of the language, or overridden), .pj/rules.json overrides.
	 */
	public static projectRows(referential: WSCReferential, project: WSCReferentialProject): ConfigRow[] {
		const file = ConfigHelpers._relative(referential, project.file);
		const fromFile = { key: "configSourceFile", values: { file } } as const;
		const rows: ConfigRow[] = [
			{ key: "name", value: [project.config.name], source: fromFile },
			{ key: "ecosystem", value: [project.config.ecosystem], source: fromFile },
			{ key: "language", value: [project.config.language], source: fromFile },
			{ key: "features", value: project.config.features, source: fromFile }
		];

		for (const part of project.parts) {
			for (const [concept, value] of Object.entries(part.concepts)) {
				rows.push({
					key: `concepts.${concept}`,
					value: [value.value],
					source: value.source === "language"
						? { key: "configSourceLanguage", values: { language: part.language } }
						: fromFile
				});
			}
		}

		return [...rows, ...ConfigHelpers._rulesRows(referential, project.rules)];
	}

	/**
	 * Rule overrides: one row per overridden check; a single "rules"
	 * row when there is none (the file absent counts as empty, said in the source).
	 */
	private static _rulesRows(referential: WSCReferential, rules: WSCRuleOverrides): ConfigRow[] {
		const file = ConfigHelpers._relative(referential, rules.file);
		const fromFile = { key: "configSourceFile", values: { file } } as const;
		const rows: ConfigRow[] = [
			...Object.entries(rules.severities).flatMap(([rule, checks]) => Object.entries(checks).map(([check, severity]): ConfigRow => ({
				key: `rules.severities[${rule}].${check}`, value: [severity], source: fromFile
			})))
		];

		if (rows.length > 0) return rows;
		return [{
			key: "rules",
			value: [],
			source: rules.found ? fromFile : { key: "configSourceFileAbsent", values: { file } }
		}];
	}

	/**
	 * A path relative to the workspace root ("projects/app/.pj/project.json"),
	 * unchanged when outside it.
	 */
	private static _relative(referential: WSCReferential, file: string): string {
		const prefix = referential.root.endsWith("/") ? referential.root : referential.root + "/";
		return file.startsWith(prefix) ? file.slice(prefix.length) : file;
	}
}
