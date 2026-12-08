import { cli } from "@app";
import { devStageConfigPath, wscConfigFileName } from "@data";


export const setDevStageDefaults = () => {
	cli.hooks().setBuiltinStageDefaults({
		file: devStageConfigPath + wscConfigFileName,
		options: {
			lang: "en"
		}
	});
}
