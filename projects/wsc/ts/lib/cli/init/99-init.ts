import {
	WSC_CHANNELS,
	WSC_EVENTS,
	WSC_GLOBALS,
	WSC_MODULES,
	WSC_SETTINGS,
	WSC_STAGES,
	WSC_TEXTS
} from "@cli/init";
import { CLI } from "@kamie-oss/core";
import { WSCAppType } from "@types";

/**
 * The WSC CLI instance: every declaration part lives in @cli/init,
 * one constant per Core shape, numbered in the order of CLI.init().
 */
export const cliInstance = (WSCApp: WSCAppType) => {
	return CLI.init({
		app: WSCApp,
		settings: WSC_SETTINGS,
		events: WSC_EVENTS,
		texts: WSC_TEXTS,
		channels: WSC_CHANNELS,
		stages: WSC_STAGES,
		globals: WSC_GLOBALS,
		modules: WSC_MODULES
	});
}
