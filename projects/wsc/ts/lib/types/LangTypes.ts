
export interface LangEngine {
	name: string;
}

export interface DevLangDict {
	lang: string;
	engine: string;
	interpreter: string;
	builder?: string | undefined;
}
