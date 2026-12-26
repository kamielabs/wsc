import { ReferentialHelpers } from "@helpers";
import { WSCActivation, WSCActiveEntry, WSCDeclarer, WSCReferential } from "@types";

/**
 * Phase "activation": chooses the active tables for the referential and,
 * among their entries, the directories and files the next phases will look for on disk
 * (state probes them, wanted builds them, plan compares them). It does not
 * look at the disk and checks no entry: it only selects.
 *
 * Active today: the table of the WSC base only, always. Ecosystems, languages
 * and opt-in features will add their own tables here, read from the referential.
 * Selected today: the directories and files of the scope workspace (relative to
 * the workspace root); the scope project comes with T2.
 */
export class ActivationManager {
	private constructor() { }

	public static create(): ActivationManager {
		return new ActivationManager();
	}

	public static createTest(): ActivationManager {
		return new ActivationManager();
	}

	public activation(referential: WSCReferential): WSCActivation {
		const declarers: WSCDeclarer[] = ["base"];
		return {
			declarers,
			entries: ReferentialHelpers.getFilteredEntries(referential.entries, { scope: "workspace", type: ["dir", "file"] })
				.filter((entry) => declarers.includes(entry.declarer))
				.map((entry): WSCActiveEntry => ({ entry, pathFromWorkspace: entry.path }))
		};
	}
}
