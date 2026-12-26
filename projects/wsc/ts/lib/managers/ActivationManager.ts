import { ActivationManagerContext } from "@contexts";
import { ReferentialHelpers } from "@helpers";
import { WSCActivation, WSCActiveEntry, WSCDeclarer, WSCReferential } from "@types";

/**
 * Phase "activation": chooses the active tables for the referential and,
 * among their entries, the directories and files the next phases will look for on disk
 * (state reads them, wanted builds them, plan compares them). It does not
 * look at the disk and checks no entry: it only selects.
 *
 * Active today: the table of the WSC base only, always. Ecosystems, languages
 * and opt-in features will add their own tables here, read from the referential.
 * Selected today: the directories and files of the scope workspace (relative to
 * the workspace root); the scope project comes with T2.
 */
export class ActivationManager {
	private constructor(
		private readonly _ctx: ActivationManagerContext
	) { }

	public static create(ctx: ActivationManagerContext): ActivationManager {
		return new ActivationManager(ctx);
	}

	public static createTest(ctx: ActivationManagerContext): ActivationManager {
		return new ActivationManager(ctx);
	}

	public async buildActivation(referential: WSCReferential): Promise<WSCActivation> {
		const { diagnostics } = this._ctx.services;
		await diagnostics.trace.enter("ActivationManager.buildActivation");

		const declarers: WSCDeclarer[] = ["base"];
		const entries = ReferentialHelpers.getFilteredEntries(referential.entries, { scope: "workspace", type: ["dir", "file"] })
			.filter((entry) => declarers.includes(entry.declarer))
			.map((entry): WSCActiveEntry => ({ entry, pathFromWorkspace: entry.path }));

		await diagnostics.debug({ key: "runActivation", values: { declarers: declarers.join(", "), count: String(entries.length) } });
		return diagnostics.trace.result("ActivationManager.buildActivation", { declarers, entries });
	}
}
