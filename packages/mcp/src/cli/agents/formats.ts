// The settings files of the agents. An edit changes the entry of GripForge and nothing else.
import { isDeepStrictEqual } from 'node:util'
import { parse } from 'smol-toml'
import { settingsFailure } from './host.js'

export const NAME = 'gripforge'

export type Entry = Record<string, unknown>

export interface Format {
	/** The entry as it reads in the file. */
	show(entry: Entry): string
	parse(text: string): Entry
	/** Null when there is none. */
	entry(settings: Entry): Entry | null
	/** Puts the entry, in place of the previous one. Null takes it away. */
	edit(text: string, entry: Entry | null): string
}

const isTable = (value: unknown): value is Entry =>
	typeof value === 'object' && value !== null && !Array.isArray(value)

function serversOf(settings: Entry, group: string): Entry {
	const servers = settings[group] ?? {}
	if (isTable(servers)) return servers
	throw settingsFailure({
		en: `"${group}" does not hold a list of servers in this file.`,
		fr: `« ${group} » ne contient pas une liste de serveurs dans ce fichier.`
	})
}

function entryOf(settings: Entry, group: string): Entry | null {
	const entry = serversOf(settings, group)[NAME]
	return entry === undefined ? null : isTable(entry) ? entry : {}
}

/** The same settings with another entry, or without any. */
function withEntry(settings: Entry, group: string, entry: Entry | null): Entry {
	const servers = { ...serversOf(settings, group) }
	if (entry) servers[NAME] = entry
	else delete servers[NAME]
	return { ...settings, [group]: servers }
}

const JSON_GROUP = 'mcpServers'

/** In Node.js 22, but not in the types of TypeScript yet. */
const { rawJSON } = JSON as unknown as { rawJSON(text: string): unknown }

/** Keeps a number as it is written: one with many digits would be rounded. */
const exact = (_key: string, value: unknown, context?: { source?: string }) =>
	typeof value === 'number' && context?.source ? rawJSON(context.source) : value

export const json: Format = {
	show: (entry) => JSON.stringify({ [JSON_GROUP]: { [NAME]: entry } }, null, 2),
	parse(text) {
		if (!text.trim()) return {}
		try {
			const settings: unknown = JSON.parse(text)
			if (isTable(settings)) return settings
		} catch {
			// Said below, without the text of the file: a key may be written there.
		}
		throw settingsFailure({
			en: 'This file is not plain JSON, or has comments that would be lost.',
			fr: "Ce fichier n'est pas du JSON simple, ou a des commentaires qui seraient perdus."
		})
	},
	entry: (settings) => entryOf(settings, JSON_GROUP),
	edit(text, entry) {
		const indent = /^\{\r?\n([ \t]+)/.exec(text.trimStart())?.[1] ?? 2
		json.parse(text)
		const settings = withEntry(JSON.parse(text.trim() || '{}', exact), JSON_GROUP, entry)
		const written = `${JSON.stringify(settings, null, indent)}\n`
		return text.includes('\r\n') ? written.replaceAll('\n', '\r\n') : written
	}
}

const TOML_GROUP = 'mcp_servers'

/** A string of JSON is also one of TOML. */
const tomlValue = (value: unknown): string =>
	Array.isArray(value) ? `[${value.map(tomlValue).join(', ')}]` : JSON.stringify(value)

const tomlLines = (entry: Entry) =>
	Object.entries(entry).map(([key, value]) => `${key} = ${tomlValue(value)}`)

/** The entry on one line, for an option of the command line. */
export const tomlInline = (entry: Entry) => `{ ${tomlLines(entry).join(', ')} }`

/** A number with many digits is not rounded. */
const readToml = (text: string): Entry => parse(text, { integersAsBigInt: 'asNeeded' })

export const toml: Format = {
	show: (entry) => [`[${TOML_GROUP}.${NAME}]`, ...tomlLines(entry)].join('\n'),
	parse(text) {
		try {
			return readToml(text)
		} catch {
			throw settingsFailure({
				en: 'This file is not valid TOML.',
				fr: "Ce fichier n'est pas du TOML valide."
			})
		}
	},
	entry: (settings) => entryOf(settings, TOML_GROUP),
	edit(text, entry) {
		const settings = toml.parse(text)
		const end = text.includes('\r\n') ? '\r\n' : '\n'
		let after = toml.entry(settings) ? withoutTables(text.split(/\r?\n/)).join(end) : text
		if (entry) {
			const rest = after.trimEnd()
			after = `${rest}${rest && end + end}${toml.show(entry).replaceAll('\n', end)}${end}`
		}
		// The tables are cut line by line, and a text on several lines may look like one: the result is read again.
		if (!holds(after, withEntry(settings, TOML_GROUP, entry)))
			throw settingsFailure({
				en: `The entry "${NAME}" of this file cannot be changed without touching the rest.`,
				fr: `L'entrée « ${NAME} » de ce fichier ne peut pas être changée sans toucher au reste.`
			})
		return after
	}
}

/** `[mcp_servers.gripforge]` and the tables inside it, with or without quotes. */
const OWN_HEADER = /^\s*\[\s*(["']?)mcp_servers\1\s*\.\s*(["']?)gripforge\2\s*[.\]]/

/** The lines without the tables of GripForge. A comment above the next table belongs to that table. */
function withoutTables(lines: string[]): string[] {
	const kept: string[] = []
	let own: string[] = []
	const close = () => {
		const rest = own.slice(own.findLastIndex((line) => !/^\s*(?:#.*)?$/.test(line)) + 1)
		// The empty line that separated the table goes with it.
		if (own.length > 0 && !rest[0]?.trim()) rest.shift()
		kept.push(...rest)
		own = []
	}
	for (const line of lines) {
		if (/^\s*\[/.test(line)) close()
		if (own.length > 0 || OWN_HEADER.test(line)) own.push(line)
		else kept.push(line)
	}
	close()
	return kept
}

function holds(text: string, expected: Entry): boolean {
	try {
		return isDeepStrictEqual(plain(readToml(text)), plain(expected))
	} catch {
		return false
	}
}

/** Without what does not count: the prototypes of the parser, and a list of servers that is there but empty. */
function plain(settings: Entry): unknown {
	const { [TOML_GROUP]: servers, ...rest } = settings
	const counted = isTable(servers) && Object.keys(servers).length > 0
	return bare(counted ? settings : rest)
}

function bare(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(bare)
	if (value instanceof Date) return value.toISOString()
	if (!isTable(value)) return value
	return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, bare(inner)]))
}
