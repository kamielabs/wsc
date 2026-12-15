import { cli } from "@app";
import { GlobalConfigRecoveryActions, ReferentialRecoveryActions } from "@data";

/**
 * Runs before every action.
 *
 * An invalid global configuration stops every action, except the recovery
 * ones (config reset, Core help and version): the user can always repair it.
 * Then an invalid referential (workspace or project target) stops every
 * action but Core help and version.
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
			return tools.message.throw(referential.event, {
				values: { file: referential.file, detail: referential.detail, expected: referential.expected }
			});
		}
	});
}
