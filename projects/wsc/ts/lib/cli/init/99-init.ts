import {
	WSC_CHANNELS,
	WSC_EVENTS,
	WSC_GLOBALS,
	WSC_MODULES,
	WSC_SETTINGS,
	WSC_STAGES
} from "@cli/init";
import { WSC_TEXTS } from "@data";
import { CLI } from "@kamie-oss/core";
import { WSCAppType } from "@types";

/**
 * The WSC CLI instance: every declaration part lives in @data/cli
 * (texts in @data), one constant per Core shape.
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
