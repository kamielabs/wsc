import { cli } from "@app";
import { GlobalConfigRecoveryActions, ReferentialRecoveryActions } from "@data";
import { ReferentialHelpers } from "@helpers";

/**
 * Runs before every action.
 *
 * An invalid global configuration stops every action, except the recovery
 * ones (config reset, Core help and version): the user can always repair it.
 * Then an invalid referential (workspace or project target: the first entry
 * of the table that failed, or a table of WSC that cannot be read) stops every action but Core help and version.
 */
export const beforeActionHook = () => {
	cli.hooks().onBeforeAction(async ({ runtime, tools }) => {

		const { moduleName, actionName } = runtime.module;
		const matches = (entry: { module: string; action?: string }) =>
			entry.module === moduleName && (entry.action === undefined || entry.action === actionName);

		const invalid = runtime.app.data.config.invalid;
		if (invalid !== undefined && !GlobalConfigRecoveryActions.some(matches)) {
			return tools.message.throw(invalid.event, {
				values: { file: invalid.file, detail: invalid.detail }
			});
		}

		const referential = runtime.app.data.referentialInvalid;
		if (referential !== undefined && !ReferentialRecoveryActions.some(matches)) {
			// A mistake in WSC itself: the entry of the table, why.
			if (referential.event === "referentialTableInvalid") {
				const problem = ReferentialHelpers.tableProblemText(referential.problem);
				return tools.message.throw(referential.event, {
					values: { entry: referential.entry, problem: tools.i18n.text(problem.key, { values: problem.values }) }
				});
			}

			// Shown like a finding: where, why, the entry (rule) that failed.
			const problem = ReferentialHelpers.problemText(referential.problem);
			return tools.message.throw(referential.event, {
				values: { path: referential.path, problem: tools.i18n.text(problem.key, { values: problem.values }), rule: referential.rule }
			});
		}
	});
}
