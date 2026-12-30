// Rules about the contract as a whole: size, names against each other, instructions, and what the
// last published version promised.
import { isDeepStrictEqual } from 'node:util'
import { citedTools, PRICE } from './cited.js'
import { citedGuides, docIdOf } from './guide-rules.js'
import { mapSchemas, shortFormOf, visitSchemas, withShortForms } from './json-schema.js'
import { hiddenBy, toolListEntry } from './listing.js'
import { checkStudioUrls } from './studio-urls.js'
import type { Contract, Finding, JsonSchema, Tool } from './types.js'

/** Everything an agent receives has a ceiling. Sizes in bytes are for the English texts sent. */
export const LIMITS = {
	tools: 42,
	hosted: 35,
	local: 7,
	alwaysLoad: 3,
	instructions: 2000,
	/** Recipes that doc_get serves. Each one is also a skill, whose description a client keeps loaded. */
	guides: 13,
	/** Some clients only show the beginning: the first paragraph must stand alone. */
	firstParagraph: 500,
	descriptionsBytes: 12 * 1024,
	/**
	 * About 25,000 tokens for a client that loads every tool at once. It bears on the longest list that one client
	 * receives: see {@link toolLists}. A new tool takes about 3 KB: keep descriptions short, and put the detail in
	 * the documentation that doc_get reads.
	 */
	toolListBytes: 100 * 1024
}

export interface ContractState {
	/** Version being prepared, from packages/mcp/package.json. */
	version: string
	/** Tools that the instructions already name while they are not stable yet. */
	awaited: readonly string[]
}

const INSTRUCTIONS = 'instructions.en.md'
const RELEASED = 'released.json'

export function checkWhole(contract: Contract, state: ContractState): Finding[] {
	return [
		...checkBudget(contract),
		...checkStudioUrls(contract),
		...checkPairs(contract.tools.map(({ name }) => name)),
		...checkWholeForms(contract.tools),
		...checkSilentForms(contract),
		...checkInstructions(contract, state.awaited),
		...checkGuideLinks(contract),
		...checkReleased(contract, state.version)
	]
}

export interface Measure {
	file: string
	what: string
	value: number
	limit: number
}

/**
 * What has a ceiling, and where it stands. Planned tools count too: the size must be known before they
 * are served.
 */
export function measureContract({ tools, instructions, guides }: Contract): Measure[] {
	const entries = tools.map(toolListEntry)
	const bytes = (value: string) => Buffer.byteLength(value)
	const listBytes = (list: Tool[]) => bytes(JSON.stringify({ tools: list.map(toolListEntry) }))
	const count = (condition: (tool: Tool) => boolean) => tools.filter(condition).length
	const measures: [string, string, number, number][] = [
		['tools', 'tools', tools.length, LIMITS.tools],
		['tools', 'hosted tools', count(({ runs }) => runs === 'hosted'), LIMITS.hosted],
		['tools', 'local tools', count(({ runs }) => runs === 'local'), LIMITS.local],
		[
			'tools',
			'tools always loaded',
			count(({ always_load }) => always_load),
			LIMITS.alwaysLoad
		],
		[
			'tools',
			'bytes of tool descriptions',
			bytes(entries.map(({ description }) => description).join('')),
			LIMITS.descriptionsBytes
		],
		[
			'tools',
			'bytes in tools/list',
			Math.max(...Object.values(toolLists(tools)).map(listBytes)),
			LIMITS.toolListBytes
		],
		['guides', 'recipes', guides.length, LIMITS.guides],
		[INSTRUCTIONS, 'characters', [...instructions].length, LIMITS.instructions],
		[
			INSTRUCTIONS,
			'characters in the first paragraph',
			[...instructions.split(/\n\s*\n/, 1)[0]!].length,
			LIMITS.firstParagraph
		]
	]
	return measures.map(([file, what, value, limit]) => ({ file, what, value, limit }))
}

/**
 * The two lists that a client may receive: no client gets every tool. The hosted server sends its own tools. The local
 * package sends the same ones without those that its tools replace ({@link hiddenBy}), then its own.
 */
export function toolLists(tools: Tool[]): { hosted: Tool[]; local: Tool[] } {
	const own = tools.filter(({ runs }) => runs === 'local')
	const hidden = hiddenBy(own)
	const hosted = tools.filter(({ runs }) => runs === 'hosted')
	return { hosted, local: [...hosted.filter(({ name }) => !hidden.has(name)), ...own] }
}

function checkBudget(contract: Contract): Finding[] {
	return measureContract(contract)
		.filter(({ value, limit }) => value > limit)
		.map(({ file, what, value, limit }) => ({
			file,
			rule: 'budget',
			message: `${value} ${what}, ${limit} at most`
		}))
}

/** `audit_game` next to `game_audit`: nobody can tell which one to call. */
export function checkPairs(names: string[]): Finding[] {
	const reversed = (name: string) => name.split('_').reverse().join('_')
	return names
		.filter((name) => name < reversed(name) && names.includes(reversed(name)))
		.map((name) => ({
			file: 'tools',
			rule: 'name',
			message: `"${name}" and "${reversed(name)}" say the same thing`
		}))
}

/** A short form sends to another tool: that tool must exist, and its own result must have the whole form. */
function checkWholeForms(tools: Tool[]): Finding[] {
	const has = (name: string, whole: JsonSchema) => {
		let found = false
		const output = tools.find((tool) => tool.name === name)?.output
		if (output)
			visitSchemas(withShortForms(output, name), (node) => {
				found ||= isDeepStrictEqual(node, whole)
			})
		return found
	}
	return tools.flatMap(({ file, output }) => {
		const missing = new Set<string>()
		visitSchemas(output, (node) => {
			const name = shortFormOf(node)?.whole_in
			if (name && !has(name, withShortForms(node, name))) missing.add(name)
		})
		return [...missing].map((name) => ({
			file,
			rule: 'short-form',
			message: `a short form sends to ${name}, which does not have the whole form in its result`
		}))
	})
}

/** A short form without a description: nothing says how to read its field, unless the instructions name it. */
function checkSilentForms({ tools, instructions }: Contract): Finding[] {
	const words = new Set(instructions.toLowerCase().match(/[a-z0-9_]+/g))
	return tools.flatMap(({ file, output }) => {
		const silent = new Set<string>()
		const visit = (schema: JsonSchema, field: string): JsonSchema => {
			const short = shortFormOf(schema)
			if (short && short.schema.description === undefined && !words.has(field.toLowerCase()))
				silent.add(field)
			const { properties, ...rest } = schema
			for (const [name, child] of Object.entries(properties ?? {}))
				visit(child as JsonSchema, name)
			return mapSchemas(rest, (child) => visit(child, field))
		}
		visit(output, 'output')
		return [...silent].map((field) => ({
			file,
			rule: 'short-form',
			message: `the short form of "${field}" has no description: write one, or name "${field}" in the instructions`
		}))
	})
}

/** The text sent at connection only names tools that the agent will find, and tells no price. */
function checkInstructions(contract: Contract, awaited: readonly string[]): Finding[] {
	const cited = citedTools(contract.instructions, contract)
	const stable = contract.tools
		.filter(({ availability }) => availability === 'stable')
		.map(({ name }) => name)
	const finding = (message: string) => ({ file: INSTRUCTIONS, rule: 'instructions', message })
	return [
		...cited
			.filter((name) => !stable.includes(name) && !awaited.includes(name))
			.map((name) => finding(`"${name}" is not a stable tool`)),
		...awaited
			.filter((name) => stable.includes(name) || !cited.includes(name))
			.map((name) => finding(`"${name}" is no longer awaited: remove it from the list`)),
		...(PRICE.test(contract.instructions)
			? [finding('no price here: the server tells what a start costs')]
			: [])
	]
}

/**
 * A recipe is read with doc_get, by the id that the instructions and the descriptions give: `mcp/guides/<id>`. One that is
 * named must exist, and one that nothing names would never be read.
 */
function checkGuideLinks({ instructions, tools, guides }: Contract): Finding[] {
	const ids = guides.map(({ id }) => docIdOf(id))
	const sources: [file: string, text: string][] = [
		[INSTRUCTIONS, instructions],
		...tools.flatMap(({ file, description }): [string, string][] => [
			[file, description.en],
			[file, description.fr]
		])
	]
	const named = new Set(sources.flatMap(([, text]) => citedGuides(text)))
	return [
		...sources.flatMap(([file, text]) =>
			citedGuides(text)
				.filter((id) => !ids.includes(id))
				.map((id) => ({ file, rule: 'guide', message: `"${id}" is not a recipe` }))
		),
		...guides
			.filter(({ id }) => !named.has(docIdOf(id)))
			.map(({ file, id }) => ({
				file,
				rule: 'guide',
				message: `nothing sends an agent to "${docIdOf(id)}": name it in the instructions or in the description of a tool`
			}))
	]
}

const minorOf = (version: string) => version.split('.').slice(0, 2).map(Number) as [number, number]
const isLaterMinor = (version: string, than: string) => {
	const [major, minor] = minorOf(version)
	const [thanMajor, thanMinor] = minorOf(than)
	return major > thanMajor || (major === thanMajor && minor > thanMinor)
}

/**
 * A published stable tool stays stable, unless the last published version already announced it as
 * deprecated and the version being prepared is a later minor one. The date of a deprecation is
 * therefore checked too: an older one would shorten that delay.
 */
function checkReleased({ tools, released }: Contract, version: string): Finding[] {
	const finding = (message: string, file = RELEASED) => ({
		file,
		rule: 'compatibility',
		message
	})
	const stable = tools.filter(({ availability }) => availability === 'stable')
	const findings = released.tools
		.filter(({ name }) => !stable.some((tool) => tool.name === name))
		.filter(({ deprecated_since: since }) => !since || !isLaterMinor(version, since))
		.map(({ name }) =>
			finding(`"${name}" is published: deprecate it for one minor version before removing it`)
		)
	const prepared = version.split('-', 1)[0]!
	for (const { name, deprecated, file } of stable) {
		const announced = released.tools.find((tool) => tool.name === name)?.deprecated_since
		if (deprecated && ![announced, prepared].includes(deprecated.since))
			findings.push(
				finding(`"${name}": deprecated.since must be ${announced ?? prepared}`, file)
			)
	}
	// The version being released records itself: the next one is compared with it.
	if (released.version === version) {
		const text = (list: Contract['released']['tools']) =>
			list
				.map(({ name, deprecated_since }) => `${name} ${deprecated_since ?? ''}`)
				.sort()
				.join()
		const actual = stable.map(({ name, deprecated }) => ({
			name,
			...(deprecated ? { deprecated_since: deprecated.since } : {})
		}))
		if (text(released.tools) !== text(actual))
			findings.push(finding(`must list exactly the stable tools of ${version}`))
	}
	return findings
}
