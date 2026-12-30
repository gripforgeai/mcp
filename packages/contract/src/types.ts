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
	/** The site has this page, and no server opens it yet. */
	availability?: 'planned'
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
	/** Without `tabs`, the studio is embedded whole. */
	embed?: { route: string; tabs?: string[] }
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
	access: {
		scope:
			| 'read'
			| 'write'
			| 'spend'
			| 'publish'
			| 'delete'
			| 'team'
			| 'project_read'
			| 'project_write'
			| 'none'
	}
	cost: 'free' | 'confirmed'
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

/** A call that a recipe shows. A value may be `$fixture.name`: one that the agent has read before. */
export interface GuideCall {
	tool: string
	arguments: Record<string, unknown>
}

export interface GuideStep {
	/** Markdown, one paragraph. */
	text: Texts
	/** The step acts only after a clear yes from the user, for that exact action. */
	needs_yes?: true
	call?: GuideCall
}

export interface GuideSection {
	id: string
	title: Texts
	/** Markdown. */
	text: Texts
}

/** A recipe, as it is written in its file: one task done with several tools. */
export interface GuideDeclaration {
	schema: 'gripforge.mcp-guide/1'
	id: string
	title: Texts
	/** One line, as `doc_search` gives it. */
	summary: Texts
	/** The skill written from this recipe. Its description, in English, says when an agent should load it. */
	skill: { name: string; description: string }
	intro: Texts
	steps: GuideStep[]
	sections?: GuideSection[]
}

/** The list of the recipes, as doc_get serves it: what it says before and after the list itself. */
export interface GuideIndex {
	title: Texts
	/** The skill of entry of the plugin: what the server says at connection, and where each recipe is. */
	skill: { name: string; description: string }
	intro: Texts
	/** What an agent cannot do, one line each. */
	limits: Texts[]
}

export interface Guide extends GuideDeclaration {
	file: string
}

/** A loaded tool: in `input` and `output`, every `$ref` is replaced by what it points to. */
export interface Tool extends ToolDeclaration {
	file: string
}

export interface Contract {
	categories: Category[]
	verbs: Verb[]
	pages: Page[]
	/** The pages that the site writes, then those of `awaitedPages`. */
	studioUrls: StudioUrls
	/**
	 * Pages of `studioUrls` that the site does not write yet: they come from studio-urls-awaited.json. A tool already
	 * offers them, the reference marks them as coming, and no version is published while one remains.
	 */
	awaitedPages: string[]
	needs: Need[]
	errors: ErrorCode[]
	released: Released
	/** Shared shapes by name (`job/jobResult`), without any `$ref`. */
	shapes: Record<string, JsonSchema>
	instructions: string
	tools: Tool[]
	guideIndex: GuideIndex
	guides: Guide[]
}
