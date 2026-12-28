import assert from 'node:assert/strict'
import test from 'node:test'
import { createManifest, loadContract } from '@gripforgeai/mcp-contract'
import {
	CONTRACT,
	contractOf,
	listWith,
	parameter,
	readTool,
	spendingTool
} from '#support/contract.mjs'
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

test('reference: an index, a page per category that has a tool, a page per tool, a page of settings', () => {
	assert.deepEqual(
		[...pagesOf(readTool()).keys()],
		['en', 'fr'].flatMap((language) =>
			['README', 'assets', 'asset_get', 'settings-studio-3d', 'settings-create'].map(
				(name) => `docs/reference/${language}/${name}.md`
			)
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
	assert.match(text, /nothing starts before `confirm`/)
	assert.doesNotMatch(text, /max_cost|quote/)
	assert.match(
		text,
		/A job, at once: the work goes on after the answer\. Or a cost to confirm: nothing was started\./
	)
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

test('settings: what each page takes, tab by tab, in the words of the tool', () => {
	const english = page('en/settings-studio-3d', readTool())
	assert.match(english, /^# 3D studio: settings/)
	assert.match(english, /\| `mesh` \| Alone in its page/)
	assert.match(english, /\| `face`, only for a character \| In the normal page/)
	assert.match(
		english,
		/## Tab `mesh`[^]*\| `light` \| `sky`, `studio` \| {2}\| Light of the `scene`\. \|/
	)
	assert.doesNotMatch(english, /\| `version` \|/)
	const french = page('fr/settings-studio-3d', readTool())
	assert.match(french, /## Onglet `mesh`[^]*Light of the `scene`\. \(fr\)/)
})

test('settings: a studio without tabs says where it opens, and shows no empty table', () => {
	const pageOf = (change) => {
		const files = listWith('studio-urls.json', ({ pages }) => {
			delete pages[0].tabs
			for (const param of pages[0].params) delete param.tabs
			change(pages[0])
		})
		return new Map(referencePages(createManifest(contractOf({ files }), '1.0.0'))).get(
			'docs/reference/en/settings-studio-3d.md'
		)
	}
	const whole = pageOf((studio) => delete studio.embed.tabs)
	assert.match(whole, /\n\nAlone in its page/)
	assert.doesNotMatch(whole, /## Tabs/)
	assert.match(whole, /## In every tab[^]*`light`/)
	assert.match(
		pageOf((studio) => delete studio.embed),
		/\n\nIn the normal page of the site: .*it\.\n/
	)
})

test('settings: a page that the site does not write yet says so, in its page and in the index', () => {
	const place = {
		id: 'studio-place',
		route: '/place/[id]/',
		embed: { route: '/place/[id]/' },
		params: [
			{
				name: 'tab',
				type: 'choice',
				values: ['place'],
				prepares: false,
				effect: { en: 'Shows a spot.', fr: 'Montre un endroit.' }
			}
		]
	}
	const files = {
		...listWith('studios.json', ({ pages }) =>
			pages.push({
				id: 'studio-place',
				path: '/place/[id]/',
				title: { en: 'Show a place', fr: 'Montrer un endroit' }
			})
		),
		'studio-urls-awaited.json': { schema: 'gripforge.studio-urls-awaited/1', pages: [place] }
	}
	const pages = new Map(referencePages(createManifest(contractOf({ files }), '1.0.0')))
	const english = pages.get('docs/reference/en/settings-studio-place.md')
	assert.match(english, /^# Show a place: settings\n\n[^\n]+\n\n\*\*Coming\.\*\* /)
	assert.match(english, /\| `place` \| Alone in its page/)
	assert.match(pages.get('docs/reference/fr/settings-studio-place.md'), /\*\*À venir\.\*\* /)
	assert.doesNotMatch(pages.get('docs/reference/en/settings-studio-3d.md'), /Coming/)
	assert.match(
		pages.get('docs/reference/en/README.md'),
		/- \[Show a place: settings\]\(settings-studio-place\.md\) \(coming\)/
	)
})

test('settings: a creation page uses the names of the generator, not those of the address', () => {
	const text = page('en/settings-create', readTool())
	assert.match(text, /## `model\.make`[^]*\| `profile` \| Quality of the model\. \|/)
	assert.doesNotMatch(text, /`quality`|`source`/)
	assert.match(text, /\| `design` \| `free` \|/)
})

test('settings: a creation page says what each generator starts from, and nothing it does not read', () => {
	const text = page('en/settings-create', readTool())
	assert.match(text, /- `asset_id`: the image to start from\./)
	assert.match(text, /- `job_id`: refused, with `validation\.failed`\./)
	assert.doesNotMatch(text, /`look`/)
})

test('settings: the starting image has the name of the argument of the tool', () => {
	const named = listWith('studio-urls.json', ({ pages }) => {
		const quality = pages[1].params.find(({ name }) => name === 'quality')
		quality.effect.en = 'Quality of the model of `concept`.'
	})
	const text = new Map(referencePages(createManifest(contractOf({ files: named }), '1.0.0'))).get(
		'docs/reference/en/settings-create.md'
	)
	assert.match(text, /Quality of the model of `asset_id`\./)
})

test('settings: a free text says how long it may be', () => {
	const worded = listWith('studio-urls.json', ({ pages }) =>
		pages[0].params.push({
			name: 'request',
			type: 'text',
			max: 500,
			prepares: true,
			effect: { en: 'What to change, in words.', fr: 'Ce qu\u2019il faut changer, en mots.' }
		})
	)
	const pages = new Map(referencePages(createManifest(contractOf({ files: worded }), '1.0.0')))
	assert.match(
		pages.get('docs/reference/en/settings-studio-3d.md'),
		/\| `request` \| free text, 500 characters at most \|/
	)
	assert.match(
		pages.get('docs/reference/fr/settings-studio-3d.md'),
		/\| `request` \| texte libre, 500 caractères au plus \|/
	)
})

test('settings: a page that no server opens yet says so, in its page and in the index', () => {
	const files = listWith('studios.json', ({ pages }) => {
		pages.find(({ id }) => id === 'studio-3d').availability = 'planned'
	})
	const pages = new Map(referencePages(createManifest(contractOf({ files }), '1.0.0')))
	assert.match(
		pages.get('docs/reference/en/settings-studio-3d.md'),
		/\n\n\*\*Coming\.\*\* No server opens this page yet\./
	)
	assert.match(
		pages.get('docs/reference/fr/settings-studio-3d.md'),
		/\n\n\*\*À venir\.\*\* Aucun serveur n'ouvre encore cette page\./
	)
	assert.match(pages.get('docs/reference/en/README.md'), /\(settings-studio-3d\.md\) \(coming\)/)
	assert.doesNotMatch(page('en/settings-studio-3d', readTool()), /Coming/)
})

test('settings: a free text that no page takes yet says what the agent does with it', () => {
	const textOf = (change) => {
		const files = listWith('studio-urls.json', ({ pages }) => {
			const param = {
				name: 'request',
				type: 'text',
				max: 500,
				prepares: true,
				effect: {
					en: 'What to change, in words.',
					fr: 'Ce qu\u2019il faut changer, en mots.'
				}
			}
			pages[0].params.push(param)
			change(param, pages[0])
		})
		const pages = new Map(referencePages(createManifest(contractOf({ files }), '1.0.0')))
		return ['en', 'fr'].map((language) =>
			pages.get(`docs/reference/${language}/settings-studio-3d.md`)
		)
	}
	const line = (text) => text.split('\n').find((row) => row.startsWith('| `request`'))
	const taken = textOf((param) => (param.tabs = ['mesh']))
	for (const text of taken) assert.doesNotMatch(line(text), /page\.not_filled/)
	// Its tab opens in the normal page only, or the page shown alone does not read it: an address never holds a text.
	for (const change of [(param) => (param.tabs = ['face']), (param) => (param.embed = false)]) {
		const [english, french] = textOf(change)
		assert.match(line(english), /No page takes it yet: .*`page\.not_filled`/)
		assert.match(line(french), /Aucune page ne le prend encore : .*`page\.not_filled`/)
		assert.doesNotMatch(line(english), /Only in the normal page/)
	}
})

test('settings: the tabs that only open the latest version are named', () => {
	const url = 'studio-urls.json'
	const limited = listWith(url, ({ pages }) => (pages[0].params[0].tabs = ['mesh']))
	const [text, whole] = [limited, {}].map((files) =>
		new Map(referencePages(createManifest(contractOf({ files }), '1.0.0'))).get(
			'docs/reference/en/settings-studio-3d.md'
		)
	)
	assert.match(text, /only open the latest version: `face`\./)
	assert.doesNotMatch(whole, /latest version/)
})

test('settings: the words that a tool tells to search are in the title of each of its pages', () => {
	const contract = loadContract(CONTRACT)
	const pages = new Map(referencePages(createManifest(contract, '1.0.0')))
	const search = contract.tools.find(({ name }) => name === 'doc_search')
	const queries = search.examples.map(({ input }) => input.query)
	for (const [name, argument, isPage] of [
		['studio_open', 'tab', ({ generators }) => !generators],
		['studio_open', 'settings', ({ generators }) => !generators],
		['generation_open', 'params', ({ generators }) => generators]
	]) {
		const schema = contract.tools.find((tool) => tool.name === name).input.properties[argument]
		for (const [language, text] of [
			['en', schema.description],
			['fr', schema['x-fr']]
		]) {
			const query = text.match(/doc_search (?:"|« )(.+?)(?:"| »)/)[1]
			if (language === 'en') assert.ok(queries.includes(query), query)
			for (const { id } of contract.studioUrls.pages.filter(isPage)) {
				const [title] = pages
					.get(`docs/reference/${language}/settings-${id}.md`)
					.toLowerCase()
					.split('\n', 1)
				for (const word of query.split(' ').filter((item) => item !== 'du'))
					assert.ok(title.includes(word), `${name}, ${language}, ${id}: ${word}`)
			}
		}
	}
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
