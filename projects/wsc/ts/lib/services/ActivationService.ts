import { BaseResources } from "@data";
import { WSCActivation, WSCReferential } from "@types";

/**
 * Activation: who is active for a referential, and what it declares.
 *
 * A service (transverse, pure, stateless): it builds a context several
 * phases read, the state phase (which paths to probe) and the wanted phase
 * (which resources to build). Never touches the machine.
 *
 * Active today: the WSC base only. Ecosystems, languages and opt-in
 * features will add their providers here, from the referential.
 */
export class ActivationService {
	private constructor() { }

	public static create(): ActivationService {
		return new ActivationService();
	}

	public static createTest(): ActivationService {
		return new ActivationService();
	}

	public activation(_referential: WSCReferential): WSCActivation {
		return {
			declarers: ["base"],
			resources: [...BaseResources]
		};
	}
}
