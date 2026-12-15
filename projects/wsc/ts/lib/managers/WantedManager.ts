import { WSCActivation, WSCBaseResource, WSCContentSource, WSCReferential, WSCState, WSCWanted, WSCWantedResource } from "@types";

/**
 * Phase "wanted": what the workspace must hold, computed from the
 * referential and the real state. Pure: never touches the machine.
 *
 * It builds what the active declarers declare (activation, computed by
 * ActivationService); providers will declare through the same contract.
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
			resources: activation.resources.map((resource) => this._base(resource, referential))
		};
	}

	private _base(resource: WSCBaseResource, referential: WSCReferential): WSCWantedResource {
		switch (resource.kind) {
			case "directory":
				return { path: resource.path, kind: "directory", nature: resource.nature, declarer: "base" };
			case "file":
				return {
					path: resource.path,
					kind: "file",
					nature: resource.nature,
					declarer: "base",
					content: this._content(resource.content, referential)
				};
		}
	}

	/**
	 * Same serialization as the JSONFile provider (4 spaces), so that a
	 * file written by one is never seen as changed by the other.
	 */
	private _content(source: WSCContentSource, referential: WSCReferential): string {
		switch (source) {
			case "workspaceConfig":
				return JSON.stringify(referential.workspace.config, null, 4);
		}
	}
}
