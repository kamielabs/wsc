import { CoreChannelsShape } from "@kamie-oss/core";

/**
 * WSC channels, given to CLI.init(). Core owns "default" (the WSC console prints there); "log" is the WSC logger.
 */
export const WSC_CHANNELS = {
	log: {
		description: "WSC log file"
	}
} as const satisfies CoreChannelsShape;
