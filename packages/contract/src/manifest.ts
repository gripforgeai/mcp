// The manifest: the whole contract in one file, for readers that must not run or parse anything else.
import { createHash } from 'node:crypto'
import { LIMITS } from './contract-rules.js'
import { docIdOf, GUIDES_DOC_ID, namedToolsOfGuide, toolsOfGuide } from './guide-rules.js'
import { ownParamsOf } from './studio-urls.js'
import type {
	Contract,
	Guide,
	GuideDeclaration,
	GuideIndex,
	Tool,
	ToolDeclaration
} from './types.js'

/** A tool of the manifest: its declaration, where every `$ref` is replaced by what it points to. */
export type ManifestTool = Omit<ToolDeclaration, 'schema'>

/** A recipe of the manifest: what doc_get serves as the page `doc_id`. */
export interface ManifestGuide extends Omit<GuideDeclaration, 'schema'> {
	doc_id: string
	/** The tools that its steps call. While one is not served, the steps that call it cannot be done. */
	tools: string[]
	/** The tools that its texts name and that no step calls. */
	named: string[]
}

export interface Manifest extends Omit<
	Contract,
	'verbs' | 'released' | 'tools' | 'guides' | 'guideIndex'
> {
	schema: 'gripforge.mcp-manifest/1'
	/** Version of the package this contract belongs to. */
	version: string
	/** See {@link fingerprintOf}. */
	fingerprint: string
	/** What a server may list at most, so that it measures its own answer with the same numbers. */
	limits: { hostedTools: number; toolListBytes: number }
	/** By page of `studioUrls`: the parameters that the server fills. The others are settings. */
	ownParams: Record<string, string[]>
	/** Pages of `studioUrls` that the site does not serve yet: a server that reads this must not open them. */
	awaitedPages: string[]
	/** Planned tools included: filter them on `availability`. */
	tools: ManifestTool[]
	/** The page that lists the recipes. */
	guideIndex: GuideIndex & { doc_id: string }
	/** In the order of their ids. A step may call a planned tool: a server leaves it out while it does not serve it. */
	guides: ManifestGuide[]
}

/** The order of everything that is generated: categories as in their list, then names. */
export function createManifest(contract: Contract, version: string): Manifest {
	const rank = (tool: Tool) => contract.categories.findIndex(({ id }) => id === tool.category)
	const { instructions, categories, pages, studioUrls, awaitedPages } = contract
	const { needs, errors, shapes, guideIndex } = contract
	const content = {
		schema: 'gripforge.mcp-manifest/1' as const,
		version,
		limits: { hostedTools: LIMITS.hosted, toolListBytes: LIMITS.toolListBytes },
		instructions,
		categories,
		pages,
		studioUrls,
		ownParams: Object.fromEntries(studioUrls.pages.map((page) => [page.id, ownParamsOf(page)])),
		awaitedPages,
		needs,
		errors,
		shapes: Object.fromEntries(
			Object.keys(shapes)
				.sort()
				.map((name) => [name, shapes[name]!])
		),
		tools: contract.tools
			.toSorted((a, b) => rank(a) - rank(b) || (a.name < b.name ? -1 : 1))
			.map(manifestTool),
		guideIndex: { doc_id: GUIDES_DOC_ID, ...guideIndex },
		guides: contract.guides
			.toSorted((a, b) => (a.id < b.id ? -1 : 1))
			.map((guide) => manifestGuide(guide, contract))
	}
	const { schema, ...rest } = content
	return { schema, fingerprint: fingerprintOf(content), ...rest }
}

/** SHA-256 of the manifest without its fingerprint, written as compact JSON in the order of its keys. */
export function fingerprintOf(manifest: Omit<Manifest, 'fingerprint'>): string {
	const content = Object.entries(manifest).filter(([key]) => key !== 'fingerprint')
	const hash = createHash('sha256').update(JSON.stringify(Object.fromEntries(content)))
	return `sha256:${hash.digest('hex')}`
}

function manifestGuide(guide: Guide, contract: Contract): ManifestGuide {
	const { id, title, summary, skill, intro, steps, sections } = guide
	return {
		id,
		doc_id: docIdOf(id),
		title,
		summary,
		skill,
		tools: toolsOfGuide(guide),
		named: namedToolsOfGuide(guide, contract),
		intro,
		steps: steps.map(({ text, needs_yes, call }) => ({
			text,
			...(needs_yes && { needs_yes }),
			...(call && { call })
		})),
		...(sections && { sections })
	}
}

/** Keys are written one by one: their order does not depend on the file of the tool. */
function manifestTool(tool: Tool): ManifestTool {
	const { name, category, since, availability, runs, reflects, access, cost, long } = tool
	const { always_load, annotations, hides, relay, deprecated } = tool
	const { title, description, input, output, errors, examples } = tool
	return {
		name,
		category,
		since,
		availability,
		runs,
		reflects,
		access,
		cost,
		long,
		always_load,
		annotations,
		...(hides && { hides }),
		...(relay && { relay }),
		...(deprecated && { deprecated }),
		title,
		description,
		input,
		output,
		errors,
		examples
	}
}
