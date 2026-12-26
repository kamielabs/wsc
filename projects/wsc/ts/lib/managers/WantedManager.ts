import { WantedManagerContext } from "@contexts";
import { WSCActivation, WSCActiveEntry, WSCReferential, WSCWanted, WSCWantedContent, WSCWantedResource } from "@types";

/**
 * Phase "wanted": describes the disk as it SHOULD be, in the form the plan
 * compares to what the state phase read.
 *
 * - Receives: the referential (the model) and the active entries (phase activation).
 * - Gives back: one wanted resource per active entry (path, directory or file,
 *   checks, and for a file the content expected), and the known project directories.
 * - Does not read the disk, does not write, does not compare: it only turns
 *   values already in memory into another form.
 *
 * The expected content of a file comes from referential.contents:
 * - ws init: the config just built in memory, ApplyManager will write it,
 * - ws check: the file read at the start of the run. .ws/wsc.json is then compared to itself:
 *   its mistakes were already refused by the referential phase.
 */
export class WantedManager {
	private constructor(
		private readonly _ctx: WantedManagerContext
	) { }

	public static create(ctx: WantedManagerContext): WantedManager {
		return new WantedManager(ctx);
	}

	public static createTest(ctx: WantedManagerContext): WantedManager {
		return new WantedManager(ctx);
	}

	public async buildWanted(referential: WSCReferential, activation: WSCActivation): Promise<WSCWanted> {
		const { diagnostics } = this._ctx.services;
		const { trace } = diagnostics;
		await trace.enter("WantedManager.buildWanted");

		const resources: WSCWantedResource[] = [];
		for (const active of activation.entries) {
			resources.push(await this._buildWantedResource(active, referential));
		}

		await diagnostics.debug({ key: "runWanted", values: { count: String(resources.length), projects: String(referential.projects.length) } });
		return trace.result("WantedManager.buildWanted", {
			root: referential.root,
			resources,
			knownProjectDirs: referential.projects.map((project) => this._getRelativeDir(referential.root, project.path))
		});
	}

	/** A directory inside the root, relative to it, ending with "/" ("projects/app/"). */
	private _getRelativeDir(root: string, dir: string): string {
		return dir.slice(root.length + 1) + "/";
	}

	/** One active entry as a wanted resource. */
	private async _buildWantedResource(active: WSCActiveEntry, referential: WSCReferential): Promise<WSCWantedResource> {
		const { entry } = active;
		await this._ctx.services.diagnostics.trace.enter("WantedManager._buildWantedResource", { entry: entry.name });

		const common = {
			path: active.pathFromWorkspace,
			rule: entry.name,
			nature: entry.nature,
			whenAbsent: entry.whenAbsent,
			check: entry.check,
			declarer: entry.declarer
		};
		return entry.type === "dir"
			? { ...common, kind: "directory" }
			: { ...common, kind: "file", content: await this._buildExpectedContent(entry.name, entry.managed, referential) };
	}

	/**
	 * The content a file must have. Owned by wsc (managed, and its value is in
	 * referential.contents): the value, and the text ApplyManager would write (same
	 * serialization as the JSONFile provider, 4 spaces); the plan compares it by
	 * meaning, never by text. Otherwise owned by the dev: never compared.
	 */
	private async _buildExpectedContent(name: string, managed: boolean, referential: WSCReferential): Promise<WSCWantedContent> {
		await this._ctx.services.diagnostics.trace.enter("WantedManager._buildExpectedContent", { entry: name, managed });

		const value = referential.contents[name];
		if (!managed || value === undefined) return { owner: "dev" };
		return { owner: "wsc", format: "json", text: JSON.stringify(value, null, 4), value };
	}
}
