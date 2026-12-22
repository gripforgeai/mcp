import assert from 'node:assert/strict'
import test from 'node:test'
import { createManifest } from '@gripforgeai/mcp-contract'
import { contractOf, parameter, readTool, spendingTool } from '#support/contract.mjs'
import { referencePages } from '#tools/gen/reference.mjs'
import { serverEntry } from '#tools/gen/server.mjs'
import { siteCatalogs } from '#tools/gen/site.mjs'
import { LANGUAGES, TEXTS } from '#tools/gen/texts.mjs'

const manifestOf = (...tools) => createManifest(contractOf({ tools }), '1.0.0')
const pagesOf = (...tools) => new Map(referencePages(manifestOf(...tools)))
const page = (name, ...tools) => pagesOf(...tools).get(`docs/reference/${name}.md`)

test('the sentences of the documentation exist in every language, in the same form', () => {
	const shape = (value) =>
		value && typeof value === 'object'
			? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)]))
			: typeof value
	for (const language of LANGUAGES)
		assert.deepEqual(shape(TEXTS[language]), shape(TEXTS.en), language)
})

test('reference: an index, a page per category that has a tool, a page per tool', () => {
	assert.deepEqual(
		[...pagesOf(readTool()).keys()],
		['en', 'fr'].flatMap((language) =>
			['README', 'assets', 'asset_get'].map((name) => `docs/reference/${language}/${name}.md`)
		)
	)
})

test('reference: each language only shows its own texts', () => {
	const french = page('fr/asset_get', readTool())
	for (const text of ['Read an asset. (fr)', "L'asset.", 'One asset (fr)', 'Wait {delay}. (fr)'])
		assert.ok(french.includes(text), text)
	assert.ok(!french.includes('The asset.'))
	const english = page('en/asset_get', readTool())
	assert.ok(english.includes('The asset.'))
	assert.ok(!english.includes('(fr)'))
})

test('reference: a planned tool says that it is not available', () => {
	const planned = readTool({ availability: 'planned' })
	assert.match(page('en/asset_get', planned), /not available yet/)
	assert.match(page('fr/asset_get', planned), /pas encore disponible/)
	assert.match(page('en/README', planned), /\| Planned \|/)
	assert.doesNotMatch(page('en/asset_get', readTool()), /not available yet/)
})

test('reference: a deprecated tool leads to the one that replaces it', () => {
	const deprecated = { since: '1.0.0', replaced_by: 'asset_get' }
	const old = readTool({ name: 'job_get', category: 'jobs', deprecated })
	assert.match(page('en/job_get', readTool(), old), /since 1\.0\.0\. Use \[asset_get\]\(/)
})

test('reference: a paid tool shows its scope, its cost and that it returns a job', () => {
	const text = page('en/job_start', spendingTool())
	assert.match(text, /`spend`/)
	assert.match(text, /never more than `max_cost`/)
	assert.match(text, /A job, at once/)
	assert.match(text, /\| `job\.id` \| `string` \| yes \| Pass it as job_id\. \|/)
})

test('reference: a text of the contract is never read as Markdown', () => {
	const input = {
		...readTool().input,
		properties: { asset_id: parameter({ description: 'a|b <key> *c* _d_ e_f' }) }
	}
	assert.ok(
		page('en/asset_get', readTool({ input })).includes('a\\|b \\<key\\> \\*c\\* \\_d\\_ e_f')
	)
})

test('reference: a placeholder is explained where it is used', () => {
	assert.match(page('en/asset_get', readTool()), /`\$fixture\.…` stands/)
	assert.doesNotMatch(page('en/asset_get', readTool()), /`\$any` stands/)
	assert.match(page('en/job_start', spendingTool()), /`\$any` stands/)
})

test('catalogue of the site: one file per language, in the order of the menu', () => {
	const manifest = manifestOf(spendingTool(), readTool())
	const [english, french] = siteCatalogs(manifest).map(([, text]) => JSON.parse(text))
	assert.deepEqual(
		siteCatalogs(manifest).map(([path]) => path),
		['generated/site/catalog.en.json', 'generated/site/catalog.fr.json']
	)
	assert.equal(english.fingerprint, manifest.fingerprint)
	assert.deepEqual(
		english.categories.map(({ id, tools }) => [id, ...tools.map(({ name }) => name)]),
		[
			['assets', 'asset_get'],
			['jobs', 'job_start']
		]
	)
	const [tool] = french.categories[0].tools
	assert.equal(tool.title, 'Read an asset (fr)')
	assert.deepEqual(tool.arguments, [
		{ name: 'asset_id', type: 'string', required: true, description: "L'asset." }
	])
	assert.deepEqual(tool.errors, [{ code: 'rate.limited', how_to_fix: 'Wait {delay}. (fr)' }])
})

test('registry: the name, the version and the repository are those of the package', () => {
	const server = JSON.parse(
		serverEntry({
			name: 'package-name',
			version: '1.2.3',
			mcpName: 'registry-name',
			repository: { url: 'git+https://github.com/gripforgeai/mcp.git' }
		})
	)
	assert.equal(server.name, 'registry-name')
	assert.equal(server.repository.url, 'https://github.com/gripforgeai/mcp')
	assert.deepEqual([server.version, server.packages[0].version], ['1.2.3', '1.2.3'])
	assert.equal(server.packages[0].identifier, 'package-name')
	assert.ok(server.description.length <= 100)
})
