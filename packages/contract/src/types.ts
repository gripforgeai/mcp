export interface Texts {
	en: string
	fr: string
}

/** A JSON Schema, as plain data. */
export type JsonSchema = { [keyword: string]: unknown }

/** `file` is relative to the folder of the contract. */
export interface Finding {
	file: string
	rule: string
	message: string
}

export interface Category {
	id: string
	objects: string[]
	title: Texts
}

export interface Verb {
	id: string
	meaning: Texts
	readOnlyHint: boolean
	destructiveHint: boolean
}

/** A page of the site that a tool can mirror. */
export interface Page {
	id: string
	path: string
	title: Texts
}

/** One value that the address of a page accepts. The site may add keys that are not read here. */
export interface UrlParam {
	name: string
	type: string
	/** Name of the same value among the parameters of the generators `catalogOf`. */
	catalog?: string
	catalogOf?: string[]
	/** Without it, the parameter is read in every tab. */
	tabs?: string[]
	/** Other parameters it needs, with the values that suit it. Empty: any value. */
	requires?: Record<string, string[]>
	only?: string
	/** `false`: read by the normal page, not by the embedded one. */
	embed?: boolean
	values?: string[]
	counts?: number[]
	min?: number
	max?: number
	sliders?: Record<string, { min: number; max: number }>
	/** It prepares a change that the user may save. Otherwise it only changes what is shown. */
	prepares: boolean
	effect: Texts
}

/** `with`: the parameters that open the page on this generator. */
export interface PageGenerator {
	tag: string
	with: Record<string, string>
}

export interface UrlPage {
	id: string
	route: string
	tabs?: { id: string; segment: string; only?: string }[]
	embed?: { route: string; tabs: string[] }
	/** A creation page: the generators it starts, and how its address opens on each. A studio has none. */
	generators?: PageGenerator[]
	params: UrlParam[]
}

/** What the addresses of the studios and of the creation pages accept, as the site wrote it. */
export interface StudioUrls {
	schema: string
	maxLength: number
	languages: { default: string; prefixed: string[] }
	pages: UrlPage[]
}

export interface Need {
	id: string
	title: Texts
}

/** `message` is present only for a code that the local package may give itself. */
export interface ErrorCode {
	code: string
	how_to_fix: Texts
	message?: Texts
}

/** The stable tools of the last published version. `version` is null before the first one. */
export interface Released {
	version: string | null
	tools: { name: string; deprecated_since?: string }[]
}

export interface ToolExample {
	id: string
	given: string
	title: Texts
	input: Record<string, unknown>
	output: Record<string, unknown>
	/** Only in the file of the tool: the example shows fields marked `x-planned`. */
	planned?: true
}

/** A tool declaration, as it is written in its file. */
export interface ToolDeclaration {
	schema: 'gripforge.mcp-tool/1'
	name: string
	category: string
	since: string
	availability: 'stable' | 'preview' | 'planned'
	runs: 'hosted' | 'local'
	reflects: ({ page: string; action?: string } | { need: string })[]
	access: { scope: 'read' | 'write' | 'spend' | 'publish' }
	cost: 'free' | 'quoted'
	long: 'none' | 'job'
	always_load: boolean
	annotations: {
		readOnlyHint: boolean
		destructiveHint: boolean
		idempotentHint: boolean
		openWorldHint: boolean
	}
	hides?: string[]
	relay?: string
	deprecated?: { since: string; replaced_by: string }
	title: Texts
	description: Texts
	input: JsonSchema
	output: JsonSchema
	errors: string[]
	examples: ToolExample[]
}

/** What a served tool will also return: its result with the fields that are coming, and examples that show them. */
export interface PlannedResult {
	/** The whole future result. The fields that are coming still carry `x-planned`. */
	output: JsonSchema
	examples: ToolExample[]
}

/**
 * A loaded tool: in `input` and `output`, every `$ref` is replaced by what it points to. What is only planned is
 * out of `output` and of `examples`: they say what is served.
 */
export interface Tool extends ToolDeclaration {
	file: string
	planned?: PlannedResult
}

export interface Contract {
	categories: Category[]
	verbs: Verb[]
	pages: Page[]
	studioUrls: StudioUrls
	needs: Need[]
	errors: ErrorCode[]
	released: Released
	/** Shared shapes by name (`job/jobResult`), without any `$ref`. */
	shapes: Record<string, JsonSchema>
	instructions: string
	tools: Tool[]
}
