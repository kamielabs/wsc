import type { TCIssue, TCSkip, TextRef } from "@types";

/**
 * One error line of a toolchain plan.
 */
export const toolchainIssueText = (capability: string, issue: TCIssue): TextRef => {
	switch (issue.kind) {
		case "scriptMissing": return {
			key: "toolchainItemScriptMissing",
			values: { path: issue.path, script: issue.script, file: issue.file, capability, type: issue.type, tool: issue.tool }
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
