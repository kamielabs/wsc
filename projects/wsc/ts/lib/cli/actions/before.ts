import { cli } from "@app";
import { GlobalConfigRecoveryActions } from "@data";

/**
 * Runs before every action.
 *
 * An invalid global configuration stops every action, except the recovery
 * ones (config reset, Core help and version): the user can always repair it.
 */
export const beforeActionHook = () => {
	cli.hooks().onBeforeAction(async ({ runtime, tools }) => {

		const invalid = runtime.app.data.config.invalid;
		if (invalid === undefined) {
			return;
		}

		const { moduleName, actionName } = runtime.module;
		const recovery = GlobalConfigRecoveryActions.some((entry) =>
			entry.module === moduleName && (entry.action === undefined || entry.action === actionName)
		);
		if (recovery) {
			return;
		}

		return tools.message.throw(invalid.event, {
			values: { file: invalid.file, detail: invalid.detail }
		});
	});
}
