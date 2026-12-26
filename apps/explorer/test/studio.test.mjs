// The address of an opened studio: where the page accepts to lead, and what the frame may read of it.
import assert from 'node:assert/strict'
import test from 'node:test'
import { hide, secretsOf, studioLink } from '../src/host/studio.js'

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

test('the token, a signature and the fragment of an address are its secrets', () => {
	assert.deepEqual(
		secretsOf(
			'https://embed.gripforge.ai/embed/studio/a1/?token=one-time-1234&tab=mesh&save=1'
		),
		['one-time-1234']
	)
	assert.deepEqual(
		secretsOf('https://gripforge.ai/x?X-Signature=s1gnature99&api_key=k3y-k3y-k3y#frag-ment'),
		['s1gnature99', 'k3y-k3y-k3y', 'frag-ment']
	)
	assert.deepEqual(secretsOf('https://gripforge.ai/studios/3d/a1/mesh/?light=sunset'), [])
	assert.equal(secretsOf('nothing'), null)
})

test('a secret is hidden in every form a server may write it', () => {
	const secret = 'a+b/c=d&e f"g'
	const body = JSON.stringify({
		plain: secret,
		inAddress: `https://embed.gripforge.ai/?token=${encodeURIComponent(secret)}`,
		inText: JSON.stringify({ url: secret })
	})
	const hidden = hide(body, [secret])
	assert.ok(!hidden.includes(secret))
	assert.ok(!hidden.includes(encodeURIComponent(secret)))
	assert.ok(!hidden.includes('a+b'))
	assert.deepEqual(JSON.parse(hidden).plain, 'hidden')
	assert.equal(hide('nothing to hide', []), 'nothing to hide')
})

test('a secret too short to be replaced withholds the whole text', () => {
	assert.equal(hide('{"url":"https://gripforge.ai/?token=1"}', ['1']), null)
})
