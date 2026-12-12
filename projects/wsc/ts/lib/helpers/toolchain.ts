import type { TCCheckIssue, TCIssue, TCSkip, TextRef } from "@types";

/**
 * One error line of a toolchain plan.
 */
export const toolchainIssueText = (capability: string, issue: TCIssue): TextRef => {
	switch (issue.kind) {
		case "scriptMissing": return {
			key: "toolchainItemScriptMissing",
			values: { path: issue.path, script: issue.script, file: issue.file, capability, type: issue.type, by: issue.by }
		};
		case "manifestUnreadable": return { key: "toolchainItemManifestUnreadable", values: { path: issue.path, file: issue.file } };
	}
};

/**
 * Why a project is skipped by a toolchain run.
 */
export const toolchainSkipText = (capability: string, skip: TCSkip): TextRef => {
	switch (skip.reason) {
		case "notApplicable": return { key: "toolchainSkippedNotApplicable", values: { path: skip.path, capability, type: skip.type } };
		case "optionalMissing": return { key: "toolchainSkippedOptional", values: { path: skip.path, script: skip.script, capability, type: skip.type } };
	}
};

/**
 * One line of a toolchain check (error or warning).
 */
export const toolchainCheckIssueText = (issue: TCCheckIssue): TextRef => {
	switch (issue.kind) {
		case "configMissing": return { key: "checkItemToolConfigMissing", values: { file: issue.file, tool: issue.tool, type: issue.type } };
		case "projectConfigMissing": return {
			key: "checkItemToolProjectConfigMissing",
			values: { path: issue.path, file: issue.file, tool: issue.tool, type: issue.type }
		};
		case "devDependencyMissing": return {
			key: "checkItemToolDevDependencyMissing",
			values: { file: issue.file, name: issue.name, tool: issue.tool, type: issue.type }
		};
		case "dependencyBuildMissing": return {
			key: "checkItemToolDependencyBuildMissing",
			values: { file: issue.file, key: issue.key, name: issue.name, tool: issue.tool, type: issue.type }
		};
		case "manifestFieldMismatch": return {
			key: "checkItemToolManifestField",
			values: { path: issue.path, file: issue.file, field: issue.field, expected: issue.expected, found: issue.found, type: issue.type }
		};
		case "scriptModified": return {
			key: "checkItemToolScriptModified",
			values: { path: issue.path, script: issue.script, found: issue.found, expected: issue.expected }
		};
		case "scriptMissing": return toolchainIssueText(issue.script, issue);
		case "manifestUnreadable": return toolchainIssueText("", issue);
	}
};
