// The address of an opened studio: where the page accepts to lead.
import assert from 'node:assert/strict'
import test from 'node:test'
import { isFollowed, rereadOf, studioLink } from '../src/host/studio.js'

const ORIGINS = ['https://embed.gripforge.ai', 'https://gripforge.ai']

test('the page only links to the origins it was given', () => {
	const address = 'https://embed.gripforge.ai/embed/studio/a1/?token=abc&tab=mesh'
	assert.deepEqual(studioLink(address, ORIGINS), { href: address })
	assert.ok(studioLink('https://gripforge.ai/studios/3d/a1/mesh/', ORIGINS))
	for (const refused of [
		'https://embed.gripforge.ai' + '.localhost/embed/',
		'https://192.0.2.1/?next=https://gripforge.ai/',
		'https://gripforge.ai' + '@192.0.2.1/',
		['https:', '', 'visitor@'].join('/') + 'gripforge.ai/',
		'http://gripforge.ai/',
		'javascript:alert(1)',
		'data:text/html,x',
		'//gripforge.ai/',
		'not an address',
		null,
		{ href: 'https://gripforge.ai/' }
	])
		assert.equal(studioLink(refused, ORIGINS), null, String(refused))
})

const SAVED = {
	source: 'gripforge-studio',
	type: 'saved',
	assetId: 'a1',
	versionId: 'v-2',
	versionNumber: 2,
	tab: 'texture'
}
const OPENED = { assetId: 'a1', followed: true }

test('a studio that saved makes the frame read its asset again, and tells it nothing else', () => {
	const asked = { type: 'reread', tool: 'asset_get', args: { asset_id: 'a1' } }
	assert.deepEqual(rereadOf(SAVED, OPENED, 'asset_get'), asked)
	// Nothing of the message goes through, whatever it holds.
	assert.deepEqual(
		rereadOf(
			{ ...SAVED, tool: 'asset_delete', args: { x: 1 }, tab: 'key' },
			OPENED,
			'asset_get'
		),
		asked
	)
})

test('any other message of a studio asks for nothing', () => {
	for (const message of [
		null,
		'saved',
		[SAVED],
		{ ...SAVED, source: 'elsewhere' },
		{ ...SAVED, type: 'ready' },
		{ ...SAVED, type: 'close' },
		{ ...SAVED, type: 'reread' },
		{ ...SAVED, assetId: 'a2' },
		{ ...SAVED, assetId: ['a1'] },
		{ ...SAVED, assetId: undefined }
	])
		assert.equal(rereadOf(message, OPENED, 'asset_get'), null, JSON.stringify(message))
	// No studio that can be followed, no asset known, no tool that reads: nothing either.
	assert.equal(rereadOf(SAVED, null, 'asset_get'), null)
	assert.equal(rereadOf(SAVED, { ...OPENED, followed: false }, 'asset_get'), null)
	assert.equal(
		rereadOf({ ...SAVED, assetId: null }, { ...OPENED, assetId: null }, 'asset_get'),
		null
	)
	assert.equal(rereadOf(SAVED, OPENED, null), null)
})

test('only a studio of another origin, with a job, keeps a way back to the page', () => {
	const page = 'https://gripforge.ai'
	const embed = 'https://embed.gripforge.ai/embed/studio/a1/?token=abc'
	assert.equal(isFollowed({ ...OPENED, href: embed }, page), true)
	assert.equal(isFollowed({ ...OPENED, href: embed, followed: false }, page), false)
	assert.equal(isFollowed({ ...OPENED, href: null }, page), false)
	// A page of the same origin could read this one: it never gets its window.
	assert.equal(isFollowed({ ...OPENED, href: `${page}/studios/3d/a1/mesh/` }, page), false)
})
