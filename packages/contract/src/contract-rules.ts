// Rules about the contract as a whole: size, names against each other, instructions, and what the
// last published version promised.
import { isDeepStrictEqual } from 'node:util'
import { isObject, shortFormOf, visitSchemas, withShortForms } from './json-schema.js'
import { hiddenBy, toolListEntry } from './listing.js'
import { checkStudioUrls } from './studio-urls.js'
import type { Contract, Finding, JsonSchema, Tool } from './types.js'

/** Everything an agent receives has a ceiling. Sizes in bytes are for the English texts sent. */
export const LIMITS = {
	tools: 34,
	hosted: 31,
	local: 4,
	alwaysLoad: 3,
	instructions: 2000,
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
		...checkInstructions(contract, state.awaited),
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
export function measureContract({ tools, instructions }: Contract): Measure[] {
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

/** The text sent at connection only names tools that the agent will find. */
function checkInstructions(contract: Contract, awaited: readonly string[]): Finding[] {
	const verbs = contract.verbs.map(({ id }) => id)
	const objects = contract.categories.flatMap((category) => category.objects)
	const fields = fieldsOf(contract)
	const words = contract.instructions.match(/\b[a-z]+(?:_[a-z]+)+\b/g) ?? []
	const cited = [...new Set(words)].filter((word) => {
		const parts = word.split('_')
		// `asset_id` starts like a tool, but it is an argument. A name that ends with a verb is a tool.
		return verbs.includes(parts.at(-1)!) || (objects.includes(parts[0]!) && !fields.has(word))
	})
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
			.map((name) => finding(`"${name}" is no longer awaited: remove it from the list`))
	]
}

/** Names of the arguments and of the fields of the results, at any depth. */
function fieldsOf({ tools, shapes }: Contract): Set<string> {
	const names = new Set<string>()
	for (const schema of [
		...tools.flatMap(({ input, output }) => [input, output]),
		...Object.values(shapes)
	]) {
		visitSchemas(schema, ({ properties }) => {
			if (isObject(properties)) for (const name of Object.keys(properties)) names.add(name)
		})
	}
	return names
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
