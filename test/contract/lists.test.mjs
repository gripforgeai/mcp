import assert from 'node:assert/strict'
import test from 'node:test'
import { findingsOf, listWith } from '#support/contract.mjs'

const found = (files) => findingsOf({ files }).map(({ file, rule }) => `${file} ${rule}`)

const refused = {
	'a missing list': [{ 'needs.json': null }, 'needs.json file'],
	'a file that has no place': [{ 'tools/notes.txt': 'x' }, 'tools/notes.txt file'],
	'a file that is not JSON': [{ 'verbs.json': '{' }, 'verbs.json json'],
	'an unknown key': [
		listWith('needs.json', (list) => (list.needs[0].note = 'x')),
		'needs.json schema'
	],
	'a display state on a page': [
		listWith('studios.json', (list) => (list.pages[0].hidden = true)),
		'studios.json schema'
	],
	'a page with a full address': [
		listWith('studios.json', (list) => (list.pages[0].path = 'https://gripforge.ai/assets/')),
		'studios.json schema'
	],
	'a title in one language': [
		listWith('categories.json', (list) => delete list.categories[0].title.fr),
		'categories.json schema'
	],
	'an object in two categories': [
		listWith('categories.json', (list) => list.categories[1].objects.push('asset')),
		'categories.json duplicate'
	],
	'a category listed twice': [
		listWith('categories.json', ({ categories }) => (categories[1].id = 'assets')),
		'categories.json duplicate'
	],
	'a verb listed twice': [
		listWith('verbs.json', ({ verbs }) => verbs.push(verbs[0])),
		'verbs.json duplicate'
	],
	'a page listed twice': [
		listWith('studios.json', ({ pages }) => pages.push(pages[0])),
		'studios.json duplicate'
	],
	'a need listed twice': [
		listWith('needs.json', ({ needs }) => needs.push(needs[0])),
		'needs.json duplicate'
	],
	'an error listed twice': [
		listWith('errors.json', ({ errors }) => errors.push(errors[0])),
		'errors.json duplicate'
	],
	'an error without a French fix': [
		listWith('errors.json', ({ errors }) => (errors[0].how_to_fix.fr = '')),
		'errors.json schema'
	],
	'an error whose languages do not use the same values': [
		listWith('errors.json', ({ errors }) => (errors[0].how_to_fix.fr = 'Attendre.')),
		'errors.json languages'
	]
}

for (const [name, [files, expected]] of Object.entries(refused)) {
	test(`refused: ${name}`, () => assert.deepEqual(found(files), [expected]))
}

const shape = ($defs) => ({ 'shapes/extra.schema.json': { $defs } })

test('shapes: a shape that uses another file is accepted', () => {
	const thing = { type: 'array', items: { $ref: 'asset.schema.json#/$defs/asset' } }
	assert.deepEqual(found(shape({ thing })), [])
})

test('shapes: a loop, a typing mistake, an empty file and a missing language are refused', () => {
	const rule = 'shapes/extra.schema.json'
	assert.deepEqual(found(shape({ loop: { $ref: '#/$defs/loop' } })), [`${rule} json-schema`])
	assert.deepEqual(found(shape({ thing: { typo: 1 } })), [`${rule} json-schema`])
	assert.deepEqual(found(shape({})), [`${rule} json-schema`])
	assert.deepEqual(found(shape({ thing: { type: 'string', description: 'A thing.' } })), [
		`${rule} languages`
	])
})
