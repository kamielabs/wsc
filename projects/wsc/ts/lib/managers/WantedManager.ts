import { WSCActivation, WSCBaseResource, WSCContentOwner, WSCReferential, WSCState, WSCWanted, WSCWantedContent, WSCWantedResource } from "@types";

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
				return { path: resource.path, kind: "directory", nature: resource.nature, whenAbsent: resource.whenAbsent, declarer: "base" };
			case "file":
				return {
					path: resource.path,
					kind: "file",
					nature: resource.nature,
					whenAbsent: resource.whenAbsent,
					declarer: "base",
					content: this._content(resource.content, referential)
				};
		}
	}

	/**
	 * The content a file must have. Owned by wsc: the value, and the text WSC
	 * writes (same serialization as the JSONFile provider, 4 spaces); a file on
	 * disk is compared by meaning (format json), never by text. Owned by the dev: not compared.
	 */
	private _content(content: WSCContentOwner, referential: WSCReferential): WSCWantedContent {
		switch (content.owner) {
			case "dev":
				return { owner: "dev" };
			case "wsc":
				switch (content.source) {
					case "workspaceConfig":
						return {
							owner: "wsc",
							format: "json",
							text: JSON.stringify(referential.workspace.config, null, 4),
							value: referential.workspace.config
						};
				}
		}
	}
}
