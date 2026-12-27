import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadContract } from '@gripforgeai/mcp-contract'
import { CONTRACT } from '#support/contract.mjs'
import { checkContractOf } from '#tools/check-contract.mjs'
import { checkCopy, COPY, copyOf, SOURCE } from '#tools/copy-studio-urls.mjs'

const REPOSITORY = dirname(CONTRACT)
const SCRIPT = fileURLToPath(import.meta.resolve('#tools/copy-studio-urls.mjs'))
const kept = readFileSync(join(REPOSITORY, COPY))

/** The contract of this repository in a folder of its own, removed after `use`. */
function inCopy(use) {
	const root = mkdtempSync(join(tmpdir(), 'mcp-copy-'))
	try {
		for (const path of [
			'contract',
			'packages/mcp/package.json',
			'tools/contract-awaited.json',
			SOURCE
		])
			cpSync(join(REPOSITORY, path), join(root, path), { recursive: true })
		const run = (source) =>
			spawnSync(process.execPath, [SCRIPT, '--root', root, source], { encoding: 'utf8' })
		return use({
			root,
			run,
			read: (path) => readFileSync(join(root, path)),
			copy: (content) => {
				const source = join(root, 'source.json')
				writeFileSync(source, content)
				return run(source)
			}
		})
	} finally {
		rmSync(root, { recursive: true })
	}
}
/** As the site writes it. */
const written = (content) => `${JSON.stringify(content, null, 2)}\n`
const changed = (change) => {
	const content = JSON.parse(kept.toString('utf8'))
	change(content)
	return written(content)
}

test('the copy of this repository is exactly what the script writes from its source', () => {
	assert.deepEqual(checkCopy(REPOSITORY), [])
	for (const [path, content] of copyOf(kept))
		assert.equal(readFileSync(join(REPOSITORY, path), 'utf8'), content.toString('utf8'), path)
	inCopy(({ copy, read }) => {
		assert.equal(copy(kept).status, 0)
		assert.deepEqual([read(COPY), read(SOURCE)], [kept, readFileSync(join(REPOSITORY, SOURCE))])
	})
})

test('one character changed by hand is refused, even when it says the same thing', () => {
	inCopy(({ root }) => {
		writeFileSync(join(root, COPY), `${kept.toString('utf8')}\n`)
		assert.deepEqual(
			checkContractOf(root).map(({ file, rule }) => [file, rule]),
			[[COPY, 'copy']]
		)
	})
})

test('a new tab and a new setting of the site reach the tool, without any other change', () => {
	inCopy(({ root, copy }) => {
		const source = changed(({ pages: [studio] }) => {
			studio.tabs.push({ id: 'later', segment: 'later' })
			studio.params.push({ ...studio.params[1], name: 'brandNew' })
		})
		assert.equal(copy(source).status, 0)
		assert.deepEqual(checkContractOf(root), [])
		const { tab, settings } = loadContract(join(root, 'contract')).tools.find(
			({ name }) => name === 'studio_open'
		).input.properties
		assert.ok(tab.enum.includes('later'))
		assert.ok(settings.propertyNames.enum.includes('brandNew'))
	})
})

/** A request in words, as the site declares it: free text of the session, with its longest length. */
const inWords = {
	name: 'request',
	type: 'text',
	max: 500,
	embed: false,
	prepares: true,
	effect: { en: 'What to change, in words.', fr: 'Ce qu\u2019il faut changer, en mots.' }
}

test('a free text of the site is a setting of the tool, and it says its longest length', () => {
	inCopy(({ root, copy }) => {
		assert.equal(copy(changed(({ pages: [studio] }) => studio.params.push(inWords))).status, 0)
		assert.deepEqual(checkContractOf(root), [])
		const { settings } = loadContract(join(root, 'contract')).tools.find(
			({ name }) => name === 'studio_open'
		).input.properties
		assert.ok(settings.propertyNames.enum.includes('request'))
	})
	const { max, ...endless } = inWords
	assert.equal(max, 500)
	refused(
		changed(({ pages: [studio] }) => studio.params.push(endless)),
		"required property 'max'"
	)
})

test('a source that is not the expected file is refused, and nothing is written', () => {
	inCopy(({ copy, read }) => {
		for (const [content, reason] of [
			['not json', /it is not JSON/],
			['null\n', /object/],
			[changed((content) => (content.schema = 'gripforge.studio-urls/2')), /schema/],
			[changed(({ pages }) => delete pages[0].params[0].effect), /effect/]
		]) {
			const { status, stderr } = copy(content)
			assert.equal(status, 1)
			assert.match(stderr, reason)
			assert.deepEqual(read(COPY), kept)
		}
	})
})

/** Refused, with this text in the message, and the two files stay as they were. */
function refused(content, reason) {
	inCopy(({ copy, read }) => {
		const before = [read(COPY), read(SOURCE)]
		const { status, stderr } = copy(content)
		assert.equal(status, 1, String(reason))
		assert.ok(stderr.includes(reason), `${reason} is not in: ${stderr}`)
		assert.deepEqual([read(COPY), read(SOURCE)], before)
	})
}

const param = ({ pages }, name) => pages[0].params.find((item) => item.name === name)
const sliders = ({ pages }) => pages[0].params.find((item) => item.sliders).sliders

const LEVELS = {
	'the file': [(content) => content, '/ '],
	languages: [({ languages }) => languages, '/languages '],
	'a page': [({ pages }) => pages[0], '/pages/0 '],
	'a tab': [({ pages }) => pages[0].tabs[0], '/pages/0/tabs/0 '],
	'the embedded page': [({ pages }) => pages[0].embed, '/pages/0/embed '],
	'a parameter of the embedded page': [
		({ pages }) => pages[0].embed.params[0],
		'/pages/0/embed/params/0 '
	],
	'a generator': [
		({ pages }) => pages.find(({ generators }) => generators).generators[0],
		'/generators/0 '
	],
	'a parameter': [({ pages }) => pages[0].params[0], '/pages/0/params/0 '],
	'a slider': [(content) => Object.values(sliders(content))[0], '/sliders/'],
	'a text': [({ pages }) => pages[0].params[0].effect, '/pages/0/params/0/effect ']
}
for (const [level, [at, path]] of Object.entries(LEVELS))
	test(`a key that nobody expects is refused, with its place: ${level}`, () => {
		const source = changed((content) => (at(content).laterKey = 'a note'))
		refused(source, path)
		refused(source, 'must NOT have additional properties (laterKey)')
	})

test('a known key with a value that cannot be used is refused, with its place', () => {
	for (const [change, reason] of [
		[(content) => (content.maxLength = '2000'), '/maxLength must be integer'],
		[({ languages }) => (languages.default = 'a language'), '/languages/default'],
		[({ pages }) => (pages[0].id = 3), '/pages/0/id must be string'],
		[({ pages }) => (pages[0].route = '/studios/../3d/'), '/pages/0/route'],
		[({ pages }) => (pages[0].tabs[0].id = {}), '/pages/0/tabs/0/id must be string'],
		[({ pages }) => (pages[0].tabs[0].segment = '../x'), '/pages/0/tabs/0/segment'],
		[(content) => (param(content, 'light').name = 7), '/name must be string'],
		[(content) => (param(content, 'light').name = '__proto__'), '/name must match'],
		[(content) => (param(content, 'light').type = 'invented'), '/type must be equal'],
		[(content) => (param(content, 'light').values = {}), '/values must be array'],
		[(content) => delete param(content, 'light').values, "required property 'values'"],
		[(content) => (param(content, 'light').requires = 'paint'), '/requires must be object'],
		[(content) => (param(content, 'light').effect.en = 'a'.repeat(5000)), '/effect/en'],
		[
			({ pages }) => (pages.find(({ generators }) => generators).generators[0].with = null),
			'/with must be object'
		],
		[({ pages }) => pages.push(pages[1]), '"studio-texture" is listed twice'],
		[
			({ pages }) => pages[0].tabs.push({ id: 'mesh', segment: 'other' }),
			'"studio-3d/mesh" is listed twice'
		]
	])
		refused(changed(change), reason)
})

const text = kept.toString('utf8')
const notText = Buffer.from(kept)
notText[kept.indexOf('Version opened')] = 0xff
const HIDDEN = {
	'a key given twice': [
		text.replace('{', '{\n  "schema": "any text",'),
		'not written as the site'
	],
	'other spaces': [`${text}\n`, 'not written as the site'],
	'bytes that are not text': [notText, 'not written as the site'],
	'a filling of spaces': [text + ' '.repeat(600 * 1024), 'over 524288 bytes']
}
for (const [what, [content, reason]] of Object.entries(HIDDEN))
	test(`what the content does not show is refused: ${what}`, () => {
		refused(content, reason)
		// Nor by hand, with fingerprints that match.
		inCopy(({ root }) => {
			for (const [path, bytes] of copyOf(Buffer.from(content)))
				writeFileSync(join(root, path), bytes)
			assert.match(checkCopy(root)[0].message, new RegExp(reason))
		})
	})

test('a file that cannot be read is said in one line', () => {
	inCopy(({ root, run }) => {
		for (const [path, code] of [
			[join(root, 'nothing.json'), 'ENOENT'],
			[root, 'EISDIR']
		]) {
			const { status, stderr } = run(path)
			assert.equal(status, 1)
			assert.equal(
				stderr,
				`source  [file]  it cannot be read (${code})\ncopy-studio-urls: 1 problem(s)\n`
			)
		}
	})
})

test('the file to copy must be given', () => {
	const { status, stderr } = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8' })
	assert.equal(status, 1)
	assert.match(stderr, /^Usage: /)
})
