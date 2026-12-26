// The address of an opened studio: where the page accepts to lead.
import assert from 'node:assert/strict'
import test from 'node:test'
import { studioLink } from '../src/host/studio.js'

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
