// The team of a space, the images of an asset page, the VFX pages and the codes an agent may write, as this repository
// declares them.
import assert from 'node:assert/strict'
import test from 'node:test'
import { loadContract } from '@gripforgeai/mcp-contract'
import { CONTRACT } from '#support/contract.mjs'

const contract = loadContract(CONTRACT)
const { tools } = contract
const tool = (searched) => tools.find(({ name }) => name === searched)
const fix = (searched) => contract.errors.find(({ code }) => code === searched).how_to_fix
const inputs = (name) => tool(name).examples.map(({ input }) => input)
const TEAM_TOOLS = ['member_list', 'member_save', 'member_delete']
const TWO_STEPS = ['member_save', 'member_delete']

test('the team has its own scope, that no other tool asks for', () => {
	const withScope = tools.filter(({ access }) => access.scope === 'team').map(({ name }) => name)
	assert.deepEqual(withScope.sort(), [...TEAM_TOOLS].sort())
	const { objects } = contract.categories.find(({ id }) => id === 'space')
	assert.deepEqual(objects, ['account', 'member'])
	for (const name of TEAM_TOOLS) {
		const {
			category,
			availability,
			runs,
			cost,
			long,
			always_load: always,
			reflects
		} = tool(name)
		assert.deepEqual(
			[category, availability, runs, cost, long, always],
			['space', 'planned', 'hosted', 'free', 'none', false],
			name
		)
		assert.deepEqual(
			reflects.map(({ page }) => page),
			['team'],
			name
		)
	}
	// A key says what it may do: the list of account_get names the new scope, which is never given by default.
	const { scopes } = tool('account_get').output.properties.key.properties
	assert.match(scopes.description, /team/)
	assert.match(scopes['x-fr'], /team/)
})

test('member_list reads the members and the open invitations of the space of the key, and changes nothing', () => {
	const { annotations, input, output, description } = tool('member_list')
	assert.deepEqual(
		[annotations.readOnlyHint, annotations.destructiveHint, annotations.idempotentHint],
		[true, false, true]
	)
	assert.deepEqual(Object.keys(input.properties), ['cursor'])
	assert.deepEqual(output.required, [
		...['members', 'invitations', 'can_manage', 'next_cursor', 'warnings']
	])
	assert.match(description.en, /space of this key/)
	assert.match(description.fr, /espace de cette clé/)
	// The addresses of other people: nothing is done with them without the user.
	assert.match(description.en, /e-mail/)
})

test('a member and an invitation have one form everywhere', () => {
	const shape = (name) => contract.shapes[`member/${name}`]
	assert.deepEqual(shape('member').required, ['member_id', 'email', 'name', 'role'])
	assert.deepEqual(shape('member').properties.role.enum, ['owner', 'admin', 'member'])
	assert.deepEqual(shape('invitation').required, [
		...['invitation_id', 'email', 'role', 'status', 'expires_at']
	])
	// The owner is never given by an invitation: the space is transferred on the site.
	assert.deepEqual(shape('invitation').properties.role.enum, ['admin', 'member'])
	assert.deepEqual(shape('invitation').properties.status.enum, ['pending', 'expired'])
})

test('member_save and member_delete act in two steps: a preview, then the yes of the user, each time', () => {
	for (const name of TWO_STEPS) {
		const { input, output, description, examples, errors, annotations } = tool(name)
		assert.equal(annotations.idempotentHint, false, name)
		assert.deepEqual(
			[input.properties.confirm.type, input.properties.confirm.minLength],
			['string', 1],
			name
		)
		assert.match(input.properties.confirm.description, /^Left out: a preview/, name)
		assert.ok(!input.required.includes('confirm'), name)
		assert.deepEqual(output.properties.confirm.type, ['string', 'null'], name)
		assert.match(description.en, /Two steps/, name)
		assert.match(description.en, /clear yes/, name)
		assert.match(description.fr, /Deux temps/, name)
		assert.match(description.fr, /oui clair/, name)
		// Both steps are shown, and the first one changes nothing.
		const [done] = output.required
		const previews = examples.filter(({ input: given }) => !('confirm' in given))
		const confirmed = examples.filter(({ input: given }) => 'confirm' in given)
		assert.ok(previews.length > 0 && confirmed.length > 0, name)
		for (const { id, output: shown } of previews) {
			assert.equal(shown[done], false, id)
			assert.notEqual(shown.confirm, null, id)
		}
		for (const { id, output: shown } of confirmed) {
			assert.equal(shown[done], true, id)
			assert.equal(shown.confirm, null, id)
		}
		for (const code of ['workspace.team_changed', 'workspace.forbidden', 'auth.scope'])
			assert.ok(errors.includes(code), `${name}: ${code}`)
		assert.ok(errors.includes('tool.outcome_unknown'), name)
	}
	assert.match(fix('workspace.team_changed').en, /without confirm/)
	assert.match(fix('tool.outcome_unknown').en, /member_list/)
})

test('member_save invites, sends an invitation again or changes a role, and never makes an owner', () => {
	const { input, output, description, annotations, errors } = tool('member_save')
	assert.equal(annotations.destructiveHint, false)
	// An invitation sends a real e-mail to somebody outside.
	assert.equal(annotations.openWorldHint, true)
	assert.deepEqual(Object.keys(input.properties), [
		...['email', 'member_id', 'invitation_id', 'role', 'confirm']
	])
	assert.deepEqual(input.properties.role.enum, ['admin', 'member'])
	assert.deepEqual(output.required, [
		...['saved', 'member', 'invitation', 'previous_role', 'confirm', 'warnings']
	])
	assert.match(description.en, /real e-mail/)
	assert.match(description.en, /every asset of the space/)
	assert.match(description.fr, /vrai e-mail/)
	const shown = inputs('member_save')
	assert.ok(shown.some((given) => 'email' in given && 'role' in given))
	assert.ok(shown.some((given) => 'member_id' in given && 'role' in given))
	assert.ok(shown.some((given) => 'invitation_id' in given && !('role' in given)))
	for (const code of [
		...['workspace.already_member', 'workspace.invitation_open', 'workspace.owner_locked'],
		...['workspace.member_not_found', 'workspace.invitation_not_found'],
		...[
			'workspace.invitation_closed',
			'workspace.invitation_mail_failed',
			'workspace.member_self'
		]
	])
		assert.ok(errors.includes(code), code)
})

test('member_delete removes a member or cancels an invitation; leaving and transferring stay on the site', () => {
	const { input, output, annotations, errors } = tool('member_delete')
	assert.equal(annotations.destructiveHint, true)
	assert.deepEqual(Object.keys(input.properties), ['member_id', 'invitation_id', 'confirm'])
	assert.deepEqual(output.required, ['deleted', 'member', 'invitation', 'confirm', 'warnings'])
	const shown = inputs('member_delete')
	assert.ok(shown.some((given) => 'member_id' in given))
	assert.ok(shown.some((given) => 'invitation_id' in given))
	for (const code of ['workspace.owner_locked', 'workspace.member_self'])
		assert.ok(errors.includes(code), code)
	// What an agent never does is sent to the page of the site.
	for (const code of ['workspace.owner_locked', 'workspace.member_self']) {
		assert.match(fix(code).en, /gripforge\.ai\/account\/team\//, code)
		assert.match(fix(code).fr, /gripforge\.ai\/fr\/account\/team\//, code)
	}
})

test('the pages of the VFX are known, and studio_open opens the studio of a visual effect', () => {
	const page = (searched) => contract.pages.find(({ id }) => id === searched)
	assert.equal(page('create-vfx').path, '/create/vfx/')
	assert.equal(page('studio-vfx').path, '/studios/vfx/[id]/[tab]/')
	const { reflects, description } = tool('studio_open')
	assert.ok(reflects.some((reflected) => reflected.page === 'studio-vfx'))
	assert.match(description.en, /visual effect/)
	assert.match(description.fr, /effet visuel/)
})

test('generation_open waits for the site to list the VFX page: its generators are read there, never written here', () => {
	const urls = contract.studioUrls
	const listed = urls.pages.some(({ id }) => id === 'create-vfx')
	const reflected = tool('generation_open').reflects.some(({ page }) => page === 'create-vfx')
	// Both at once, or neither: a page that the tool cannot open is not promised.
	assert.equal(reflected, listed)
})

test('the images and videos of an asset page are read by asset_get and changed by asset_update', () => {
	const item = contract.shapes['media/media']
	assert.deepEqual(item.required, ['media_id', 'kind', 'url', 'caption', 'cover'])
	assert.deepEqual(item.properties.kind.enum, ['image', 'video'])
	const read = tool('asset_get').output.properties.media
	// One form: the shared shape, wherever a page is read or changed.
	assert.deepEqual(read.items, item)
	const { input, output, description, reflects, access, errors } = tool('asset_update')
	// The site asks for nothing more than the right to change the asset, to remove an image too.
	assert.equal(access.scope, 'write')
	assert.ok(reflects.some(({ action }) => /images and videos/.test(action)))
	assert.doesNotMatch(description.en, /Images: on the site/)
	assert.doesNotMatch(description.fr, /Images : sur le site/)
	const { media } = input.properties
	assert.equal(media.type, 'array')
	assert.deepEqual([media.minItems, media.maxItems], [1, 30])
	assert.deepEqual(Object.keys(media.items.properties), [
		...['media_id', 'upload_id', 'video_url', 'caption', 'cover', 'position', 'remove']
	])
	// Nothing is removed by being left out: a removal is written.
	assert.match(media.description, /stay/)
	assert.deepEqual(media.items.properties.remove.const, true)
	assert.equal(media.items.properties.caption.maxLength, 300)
	assert.deepEqual(output.properties.media.items, item)
	assert.deepEqual(tool('media_upload').output.properties.media.items, item)
	for (const code of ['asset.media_not_found', 'asset.media_limit', 'asset.media_video'])
		assert.ok(errors.includes(code), code)
	const shown = inputs('asset_update').flatMap((given) => given.media ?? [])
	assert.ok(shown.some((given) => 'upload_id' in given && given.cover === true))
	assert.ok(shown.some((given) => 'video_url' in given))
	assert.ok(shown.some((given) => 'media_id' in given && 'position' in given))
	assert.ok(shown.some((given) => 'media_id' in given && given.remove === true))
})

test('an image of an asset page is sent as such: upload_start says its use, media_upload does it all from the computer', () => {
	const { use } = tool('upload_start').input.properties
	assert.deepEqual(use.enum, ['asset', 'media'])
	assert.equal(use.default, 'asset')
	assert.match(use.description, /asset_update/)
	assert.ok(inputs('upload_start').some((given) => given.use === 'media'))
	const local = tool('media_upload')
	assert.deepEqual(
		[local.category, local.runs, local.availability, local.access.scope, local.long],
		['assets', 'local', 'planned', 'write', 'none']
	)
	assert.deepEqual(local.input.required, ['file_path', 'asset_id'])
	assert.deepEqual(Object.keys(local.input.properties), [
		...['file_path', 'asset_id', 'caption', 'cover']
	])
	// It hides nothing: asset_upload already hides the two steps of an upload.
	assert.equal(local.hides, undefined)
	assert.deepEqual(local.output.required, ['asset_id', 'media', 'warnings'])
})

test('an agent finds the categories, types, tags and licenses that exist instead of guessing them', () => {
	assert.ok(inputs('doc_search').some(({ query }) => query === 'asset labels'))
	assert.match(tool('doc_search').description.en, /categories, tags and licenses/)
	assert.match(tool('doc_search').description.fr, /catégories, étiquettes et licences/)
	const update = tool('asset_update').input.properties
	for (const name of ['category', 'kind', 'licenses'])
		assert.match(update[name].description, /doc_search "asset labels"/, name)
	for (const code of [
		...['asset.category_not_found', 'asset.kind_category', 'asset.license_invalid']
	]) {
		assert.match(fix(code).en, /doc_search "asset labels"/, code)
		assert.match(fix(code).fr, /doc_search « étiquettes d'asset »/, code)
	}
})
