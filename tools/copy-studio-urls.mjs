// Copies the file of the addresses, which the site writes, to contract/studio-urls.json:
//   npm run copy:urls -- <file>
// The copy is the same, byte for byte: nothing is transformed, so nothing can be lost on the way. The fingerprints of
// the source are kept in studio-urls-source.json: check-contract.mjs refuses a copy changed by hand.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { createValidator, problemsOf } from '@gripforgeai/mcp-contract'
import { jsonText } from './gen/json.mjs'
import { isMain, report } from './lib/report.mjs'
import { rootFromArgs } from './lib/tree.mjs'

/** @typedef {import('./lib/report.mjs').Finding} Finding */

export const COPY = 'contract/studio-urls.json'
export const SOURCE = 'tools/studio-urls-source.json'
const SCHEMAS = ['tool.schema.json', 'lists.schema.json']

const hash = (algorithm, ...parts) => {
	const sum = createHash(algorithm)
	for (const part of parts) sum.update(part)
	return sum.digest('hex')
}

/**
 * What tells one version of the source from another. `gitBlob` is the name Git gives to this content: in the
 * repository of the site, `git log --find-object=<gitBlob> -- <its path>` finds the commit it comes from.
 * @param {Buffer} source
 */
export const sourceOf = (source) => ({
	schema: JSON.parse(source.toString('utf8')).schema,
	sha256: hash('sha256', source),
	gitBlob: hash('sha1', `blob ${source.length}\0`, source)
})

/**
 * The files to write for this source.
 * @param {Buffer} source
 * @returns {Map<string, string | Buffer>}
 */
export const copyOf = (source) =>
	new Map([
		[COPY, source],
		[SOURCE, jsonText(sourceOf(source))]
	])

/**
 * Why this source cannot be copied: not JSON, another version of its form, or something missing that is read here.
 * @param {Buffer} source
 * @returns {string[]}
 */
export function problemsOfSource(source, root) {
	const schemaOf = (name) => JSON.parse(readFileSync(join(root, 'contract/schema', name), 'utf8'))
	let content
	try {
		content = JSON.parse(source.toString('utf8'))
	} catch {
		return ['it is not JSON']
	}
	const validator = createValidator(
		Object.fromEntries(SCHEMAS.map((name) => [name, schemaOf(name)]))
	)
	return problemsOf(validator.compile({ $ref: 'lists.schema.json#/$defs/studioUrls' }), content)
}

/**
 * The copy is exactly what this script writes from the source it was made from.
 * @returns {Finding[]}
 */
export function checkCopy(root) {
	const actual = readFileSync(join(root, COPY))
	const written = JSON.parse(readFileSync(join(root, SOURCE), 'utf8'))
	const same = Object.entries(sourceOf(actual)).every(([key, value]) => written[key] === value)
	return same
		? []
		: [{ file: COPY, rule: 'copy', message: 'changed by hand: run "npm run copy:urls"' }]
}

function main(args) {
	const { positionals, values } = parseArgs({
		args,
		allowPositionals: true,
		options: { root: { type: 'string' } }
	})
	if (positionals.length !== 1) {
		console.error('Usage: npm run copy:urls -- <file of the addresses, written by the site>')
		process.exitCode = 1
		return
	}
	const root = rootFromArgs(values.root ? ['--root', values.root] : [])
	const source = readFileSync(positionals[0])
	const problems = problemsOfSource(source, root)
	if (problems.length > 0)
		return report(
			'copy-studio-urls',
			problems.map((message) => ({ file: 'source', rule: 'schema', message }))
		)
	for (const [path, content] of copyOf(source)) writeFileSync(join(root, path), content)
	console.log(`${COPY}: sha256 ${sourceOf(source).sha256}`)
	console.log('Now run "npm run gen", then "npm run check".')
}

if (isMain(import.meta)) main(process.argv.slice(2))
