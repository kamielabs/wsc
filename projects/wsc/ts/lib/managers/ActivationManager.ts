import { BaseReferential } from "@data";
import { ReferentialHelpers } from "@helpers";
import { ReferentialTable, WSCActivation, WSCActiveLine, WSCReferential } from "@types";

/**
 * Phase "activation": chooses the active tables for the referential and,
 * among their lines, the path lines the next phases will look for on disk
 * (state probes them, wanted builds them, plan compares them). It does not
 * look at the disk and checks no line: it only selects.
 *
 * Active today: the table of the WSC base only, always. Ecosystems, languages
 * and opt-in features will add their own tables here, read from the referential.
 * Selected today: the path lines of the scope workspace (relative to the
 * workspace root); the scope project comes with T2.
 */
export class ActivationManager {
	private constructor() { }

	public static create(): ActivationManager {
		return new ActivationManager();
	}

	public static createTest(): ActivationManager {
		return new ActivationManager();
	}

	public activation(_referential: WSCReferential): WSCActivation {
		const tables: ReferentialTable[] = [BaseReferential];
		return {
			declarers: tables.map((table) => table.component),
			lines: tables.flatMap((table) => ReferentialHelpers.getFilteredLines(table, { scope: "workspace", type: ["dir", "file"] })
				.map((line): WSCActiveLine => ({ declarer: table.component, line, path: line.path })))
		};
	}
}
