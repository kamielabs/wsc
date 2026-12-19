import { BaseReferential } from "@data";
import { ReferentialHelpers } from "@helpers";
import { ReferentialTable, WSCActivation, WSCActiveLine, WSCReferential } from "@types";

/**
 * Phase "activation": which tables are active for the referential, and which
 * of their lines the next phases compare to the disk (state probes them,
 * wanted builds them, plan compares them). Pure: never touches the machine,
 * never checks a line.
 *
 * Active today: the table of the WSC base only, always. Ecosystems, languages
 * and opt-in features will add their own tables here, read from the referential.
 * Compared to the disk today: the dir and file lines of the workspace scope;
 * the project scope ones come with T2.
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
			lines: tables.flatMap((table) => this._diskLines(table))
		};
	}

	/** The dir and file lines of the workspace scope of a table, with their path relative to the root. */
	private _diskLines(table: ReferentialTable): WSCActiveLine[] {
		const active: WSCActiveLine[] = [];
		for (const line of ReferentialHelpers.lines(table)) {
			if (line.type === "prop") continue;
			const parts = ReferentialHelpers.parse(line.path);
			if (parts.scope !== "workspace") continue;
			active.push({ declarer: table.component, line, path: parts.relative });
		}
		return active;
	}
}
