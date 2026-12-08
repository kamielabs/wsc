import { CoreEventLevel, CoreEventPhase } from "@kamie-oss/core";

export type ConsoleDisplayMode = "pretty" | "raw";

export type ConsoleManagerSettings = {
	colorMode?: boolean;
	displayMode?: ConsoleDisplayMode;

	/**
	 * Remplace / étend CoreConsoleSettings.
	 * Obligatoire si WSC prend la main comme runtime listener.
	 */
	level?: keyof typeof CoreEventLevel;
	showTS?: boolean;
	showLevel?: boolean;
	showPhase?: boolean;
};


// export type Printable =
// 	| string
// 	| number
// 	| boolean
// 	| null
// 	| undefined
// 	| string[]
// 	| Record<string, unknown>
// 	| Array<Record<string, unknown>>;

export type PrintableValue =
	| string
	| string[]
	| Record<string, unknown>;

export type PrintableResult = {
	success: boolean;
	data: PrintableValue;
};

export type Printable = PrintableValue | PrintableResult;

export type PrintableEvent = {
	ts?: number | string | Date;
	name: string;
	level: CoreEventLevel;
	phase: CoreEventPhase;
	message?: string;
	content?: string;
	values?: Record<string, unknown>;
};
