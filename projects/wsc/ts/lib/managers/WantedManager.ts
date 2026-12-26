import { WSCActivation, WSCActiveEntry, WSCReferential, WSCState, WSCWanted, WSCWantedContent, WSCWantedResource } from "@types";

/**
 * Phase "wanted": what the workspace must hold, one resource per active entry
 * (phase activation, ActivationManager). Pure: never touches the
 * machine, never compares (the plan does).
 *
 * The content a file must have, from its entry:
 * - managed (WSC writes it) and its content held by the referential
 *   (referential.contents, by entry name): WSC owns it, compared by meaning,
 * - otherwise (managed false: the dev writes it): never compared.
 */
export class WantedManager {
	private constructor() { }

	public static create(): WantedManager {
		return new WantedManager();
	}

	public static createTest(): WantedManager {
		return new WantedManager();
	}

	/**
	 * The wanted state for this referential.
	 * The real state is part of the contract (a provider may need it); the base does not.
	 */
	public wanted(referential: WSCReferential, activation: WSCActivation, _state: WSCState): WSCWanted {
		return {
			root: referential.root,
			resources: activation.entries.map((active) => this._resource(active, referential)),
			projects: referential.projects.map((project) => this._relativeDir(referential.root, project.path))
		};
	}

	/** A directory inside the root, relative to it, ending with "/" ("projects/app/"). */
	private _relativeDir(root: string, dir: string): string {
		return dir.slice(root.length + 1) + "/";
	}

	private _resource(active: WSCActiveEntry, referential: WSCReferential): WSCWantedResource {
		const { entry } = active;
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
			: { ...common, kind: "file", content: this._content(entry.name, entry.managed, referential) };
	}

	/**
	 * The content a file must have. Owned by wsc: the value, and the text WSC
	 * writes (same serialization as the JSONFile provider, 4 spaces); a file on
	 * disk is compared by meaning (format json), never by text. Owned by the dev: not compared.
	 */
	private _content(name: string, managed: boolean, referential: WSCReferential): WSCWantedContent {
		const value = referential.contents[name];
		if (!managed || value === undefined) return { owner: "dev" };
		return { owner: "wsc", format: "json", text: JSON.stringify(value, null, 4), value };
	}
}
