import { ConfigResetAction, ConfigSetAction, ConfigShowAction } from "@cli/modules/config";

/**
 * Module config (cfg): registers one hook per action, one file per action.
 */
export const ConfigModule = () => {
	ConfigShowAction();
	ConfigSetAction();
	ConfigResetAction();
}
