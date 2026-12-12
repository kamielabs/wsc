import type { ManifestIssue, PJCheckEntry, PJCheckIssue, PJListEntry, PJListIssue, RuleRef, TextRef } from "@types";

/**
 * Reason why a directory of the projects directory is not a valid project.
 */
export const projectIssueText = (issue: PJListIssue): TextRef => {
	if (issue.kind === "duplicateName") return { key: "projectIssueDuplicateName", values: { detail: issue.detail } };
	switch (issue.event) {
		case "projectConfigMissing": return { key: "projectIssueMissing", values: { detail: issue.detail } };
		case "projectConfigInvalidJson": return { key: "projectIssueInvalidJson", values: { detail: issue.detail } };
		case "projectConfigUnsupportedVersion": return { key: "projectIssueUnsupportedVersion", values: { detail: issue.detail } };
		case "projectConfigUnknownKey": return { key: "projectIssueUnknownKey", values: { detail: issue.detail } };
		case "projectConfigInvalid": return { key: "projectIssueInvalid", values: { detail: issue.detail } };
	}
};

/**
 * State column of a listed project.
 */
export const projectStateText = (entry: PJListEntry): TextRef => {
	switch (entry.state) {
		case "ok": return { key: "projectStateOk", values: {} };
		case "unmanaged": return { key: "projectStateUnmanaged", values: {} };
		case "invalid": return projectIssueText(entry.issue);
	}
};

/**
 * One error line of a check: `path` is the workspace root (".") or a project path.
 */
export const manifestIssueText = (path: string, issue: ManifestIssue): TextRef => {
	switch (issue.kind) {
		case "manifestMissing": return { key: "checkItemManifestMissing", values: { path, file: issue.file } };
		case "manifestInvalid": return { key: "checkItemManifestInvalid", values: { path, file: issue.file } };
		case "manifestMismatch": return { key: "checkItemManifestMismatch", values: { path, file: issue.file, expected: issue.expected, found: issue.found } };
	}
};

/**
 * One line of a projects check. The `invalid` reason is a text itself: it
 * is returned as `reason` for the caller to render first. `rule`: the rule
 * the finding breaks (its severity applies), absent for a WSC invariant (error).
 */
export const projectCheckIssueText = (path: string, issue: PJCheckIssue): { item: TextRef; reason?: TextRef; rule?: RuleRef } => {
	switch (issue.kind) {
		case "invalid": return { item: { key: "checkItemProjectInvalid", values: { path } }, reason: projectIssueText(issue.issue) };
		case "outside": return { item: { key: "checkItemProjectOutside", values: { path, projectsDir: issue.projectsDir } } };
		case "manifestMismatch": return { item: manifestIssueText(path, issue), rule: issue.rule };
		default: return { item: manifestIssueText(path, issue) };
	}
};

/**
 * Every finding of a projects check, in order.
 */
export const projectsCheckItems = (projects: PJCheckEntry[]): { item: TextRef; reason?: TextRef; rule?: RuleRef }[] =>
	projects.flatMap((project) => project.issues.map((issue) => projectCheckIssueText(project.path, issue)));
