// The team of a space, the images of an asset page, the VFX pages and the codes an agent may write, as this repository
// declares them.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { isAlone, loadContract, tabsOf } from '@gripforgeai/mcp-contract'
import { CONTRACT } from '#support/contract.mjs'

const contract = loadContract(CONTRACT)
const { tools } = contract
const tool = (searched) => tools.find(({ name }) => name === searched)
const fix = (searched) => contract.errors.find(({ code }) => code === searched).how_to_fix
const inputs = (name) => tool(name).examples.map(({ input }) => input)
const TEAM_TOOLS = ['member_list', 'member_save', 'member_delete']
/** The English and the French part of the README of a category of tools. */
const readme = (category) => {
	const text = readFileSync(join(CONTRACT, 'tools', category, 'README.md'), 'utf8')
	// A sentence may be cut by the end of a line.
	const [en, fr] = text.replace(/\s+/g, ' ').split('**Français.**')
	return { en, fr }
}
const README = readme('space')
const ASSETS_README = readme('assets')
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
			['space', 'stable', 'hosted', 'free', 'none', false],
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
	// What member_list gives always exists: its identifier and its end are never null.
	assert.equal(shape('invitation').properties.invitation_id.type, 'string')
	assert.equal(shape('invitation').properties.expires_at.type, 'string')
})

test('the preview of a new invitation gives no identifier: nothing exists that an agent could send back', () => {
	const preview = contract.shapes['member/invitationPreview']
	const invitation = contract.shapes['member/invitation']
	// Same fields as an invitation: only the two that do not exist yet may be null.
	assert.deepEqual(preview.required, invitation.required)
	assert.deepEqual(Object.keys(preview.properties), Object.keys(invitation.properties))
	assert.deepEqual(preview.properties.invitation_id.type, ['string', 'null'])
	assert.deepEqual(preview.properties.expires_at.type, ['string', 'null'])
	for (const name of ['invitation_id', 'expires_at']) {
		assert.match(
			preview.properties[name].description,
			/^Null in the preview of a new invitation/,
			name
		)
		assert.match(
			preview.properties[name]['x-fr'],
			/^Null dans l'aperçu d'une nouvelle invitation/,
			name
		)
	}
	for (const name of ['email', 'role', 'status'])
		assert.deepEqual(preview.properties[name], invitation.properties[name], name)
	// A confirm alone is refused: what the preview says to send back is the same arguments, with confirm.
	const sentBack = preview.properties.invitation_id
	assert.match(sentBack.description, /Send back the same email and role, with confirm/)
	assert.match(sentBack['x-fr'], /Renvoyer les mêmes email et role, avec confirm/)
	assert.doesNotMatch(sentBack.description, /Nothing but confirm/)
	assert.doesNotMatch(sentBack['x-fr'], /Seul confirm/)
	for (const text of [README.en, README.fr])
		assert.doesNotMatch(text, /only `confirm`|seul `confirm`/)
	const { output, examples } = tool('member_save')
	assert.deepEqual(output.properties.invitation.anyOf[0], preview)
	const shown = (id) => examples.find((example) => example.id === id).output.invitation
	assert.deepEqual(
		[shown('invite-preview').invitation_id, shown('invite-preview').expires_at],
		[null, null]
	)
	// Once it is sent, and for one that is sent again, the invitation exists: the schema cannot tie null to the
	// preview, so the text of the result says it, and no example that is done shows a null.
	const said = output.properties.invitation
	assert.match(said.description, /saved is true.*never null/)
	assert.match(said['x-fr'], /saved vaut true.*jamais null/)
	for (const { id, output: result } of examples) {
		if (!result.saved || result.invitation === null) continue
		assert.notEqual(result.invitation.invitation_id, null, id)
		assert.notEqual(result.invitation.expires_at, null, id)
	}
	assert.ok(examples.some(({ output: result }) => result.saved && result.invitation !== null))
	// member_delete and member_list only show invitations that exist.
	const strict = contract.shapes['member/invitation']
	assert.deepEqual(tool('member_delete').output.properties.invitation.anyOf[0], strict)
	assert.deepEqual(tool('member_list').output.properties.invitations.items, strict)
})

test('one gesture per call: each argument of member_save and member_delete says what it goes with, and the rest is refused', () => {
	const save = tool('member_save').input.properties
	assert.match(save.email.description, /With role\. Not with member_id nor invitation_id/)
	assert.match(save.email['x-fr'], /Avec role\. Pas avec member_id ni invitation_id/)
	assert.match(save.member_id.description, /With role\. Not with email nor invitation_id/)
	assert.match(save.member_id['x-fr'], /Avec role\. Pas avec email ni invitation_id/)
	assert.match(save.invitation_id.description, /Not with email, member_id nor role/)
	assert.match(save.invitation_id['x-fr'], /Pas avec email, member_id ni role/)
	assert.match(save.role.description, /With email or member_id/)
	assert.match(save.role['x-fr'], /Avec email ou member_id/)
	const remove = tool('member_delete').input.properties
	assert.match(remove.member_id.description, /Not with invitation_id/)
	assert.match(remove.invitation_id.description, /Not with member_id/)
	for (const name of TWO_STEPS) {
		const { confirm } = tool(name).input.properties
		// A confirm alone names nothing: it goes with the arguments of its preview.
		assert.match(confirm.description, /with the same arguments/, name)
		assert.match(confirm['x-fr'], /avec les mêmes arguments/, name)
		assert.ok(tool(name).errors.includes('validation.failed'), name)
		// Every example shows one gesture, and only one.
		for (const { id, input } of tool(name).examples) {
			const named = ['email', 'member_id', 'invitation_id'].filter((key) => key in input)
			assert.equal(named.length, 1, id)
			if (name === 'member_save')
				assert.equal('role' in input, !('invitation_id' in input), id)
		}
	}
	// An address as long as the site takes.
	assert.equal(save.email.maxLength, 320)
})

test('one gesture per call: the examples show every set of arguments that is accepted, and no other', () => {
	// The table of the README of the category, as data. confirm goes with each of them, never alone.
	const ACCEPTED = {
		member_save: [['email', 'role'], ['member_id', 'role'], ['invitation_id']],
		member_delete: [['member_id'], ['invitation_id']]
	}
	const setOf = (input) =>
		Object.keys(input)
			.filter((key) => key !== 'confirm')
			.sort()
			.join(' + ')
	for (const [name, sets] of Object.entries(ACCEPTED)) {
		const accepted = sets.map((keys) => [...keys].sort().join(' + '))
		const shown = tool(name).examples.map(({ input }) => setOf(input))
		assert.deepEqual([...new Set(shown)].sort(), [...accepted].sort(), name)
		// Every argument but confirm is in a set: none is left without a gesture.
		const named = Object.keys(tool(name).input.properties).filter((key) => key !== 'confirm')
		assert.deepEqual([...new Set(sets.flat())].sort(), [...named].sort(), name)
	}
	// What is refused is written where the server that answers these tools reads it, in both languages.
	for (const refused of [
		...[
			'`confirm` alone',
			'`role` alone',
			'`email` without `role`',
			'`role` with `invitation_id`'
		],
		'two of `email`, `member_id` and `invitation_id` together'
	])
		assert.ok(README.en.includes(refused), refused)
	for (const refused of [
		...['`confirm` seul', '`role` seul', '`email` sans `role`', '`role` avec `invitation_id`'],
		'deux parmi `email`, `member_id` et `invitation_id`'
	])
		assert.ok(README.fr.includes(refused), refused)
	assert.match(README.en, /refused with `validation\.failed`, and nothing is done/)
})

test('an item of media names one image or video, and only one: the rest is refused before anything changes', () => {
	const NAMES = ['media_id', 'upload_id', 'video_url']
	const items = inputs('asset_update').flatMap((given) => given.media ?? [])
	for (const item of items) {
		assert.equal(NAMES.filter((key) => key in item).length, 1, JSON.stringify(item))
		// remove goes with media_id, alone.
		if ('remove' in item) assert.deepEqual(Object.keys(item).sort(), ['media_id', 'remove'])
	}
	for (const name of NAMES)
		assert.ok(
			items.some((item) => name in item),
			name
		)
	const { properties } = tool('asset_update').input.properties.media.items
	assert.match(properties.media_id.description, /never two of the three/)
	assert.match(properties.media_id['x-fr'], /jamais deux des trois/)
	assert.match(properties.remove.description, /^With media_id alone/)
	assert.match(properties.remove['x-fr'], /^Avec media_id seul/)
	assert.match(
		ASSETS_README.en,
		/\*\*One of the three\.\*\*.*`validation\.failed`.*nothing is changed/s
	)
	assert.match(
		ASSETS_README.fr,
		/\*\*Une des trois\.\*\*.*`validation\.failed`.*rien n'est changé/s
	)
})

test('a refusal that the site already gives keeps the code of the site', () => {
	const { errors } = tool('asset_update')
	const codes = contract.errors.map(({ code }) => code)
	for (const code of ['asset.media_cover_image', 'asset.media_video_url']) {
		assert.ok(codes.includes(code), code)
		assert.ok(errors.includes(code), code)
	}
	for (const code of ['asset.media_cover', 'asset.media_video'])
		assert.ok(!codes.includes(code), code)
	// Parts that are missing: the answer names the call to make again for an image of a page too.
	assert.match(fix('upload.incomplete').en, /asset_update \(media\)/)
	assert.match(fix('upload.incomplete').fr, /asset_update \(media\)/)
	assert.match(fix('upload.incomplete').en, /media_upload/)
})

test('member_list says that a simple member reads no invitation', () => {
	const { invitations } = tool('member_list').output.properties
	assert.match(invitations.description, /Empty unless can_manage/)
	assert.match(invitations['x-fr'], /Vide sans can_manage/)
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
		assert.match(input.properties.confirm.description, /10 minutes/, name)
		assert.match(input.properties.confirm['x-fr'], /10 minutes/, name)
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

test('studio_open still sends an agent that has no screen to generator_list', () => {
	const { description } = tool('studio_open')
	assert.match(description.en, /not by hand, or no screen: generator_list/)
	assert.match(description.fr, /sans la main ou sans écran : generator_list/)
	// Nothing left for it: the page, the tabs and the job are still said.
	for (const said of [
		/visual effect/,
		/Tab face: a character/,
		/rigged/,
		/job_get/,
		/opened says window/
	])
		assert.match(description.en, said)
	for (const said of [
		/effet visuel/,
		/Onglet face : personnage/,
		/riggé/,
		/job_get/,
		/opened = window/
	])
		assert.match(description.fr, said)
})

test('the site gives the addresses of the VFX: both tabs of the studio open alone, and the page that creates takes no setting', () => {
	const page = (searched) => contract.studioUrls.pages.find(({ id }) => id === searched)
	const studio = page('studio-vfx')
	assert.deepEqual(tabsOf(studio), ['editor', 'source'])
	for (const tab of ['editor', 'source']) assert.equal(isAlone(studio, tab), true, tab)
	assert.deepEqual(
		studio.params.map(({ name, embed }) => [name, embed !== false]),
		[
			['version', true],
			['request', false]
		]
	)
	const create = page('create-vfx')
	assert.deepEqual(create.generators, [{ tag: 'vfx.generate', with: {} }])
	assert.deepEqual(create.params, [])
})

test('an effect is created, edited and saved: the tools and the recipe of the studios say how', () => {
	const open = tool('generation_open')
	assert.ok(open.reflects.some(({ page }) => page === 'create-vfx'))
	assert.match(open.description.en, /visual effect/)
	assert.match(open.description.fr, /effet visuel/)
	const page = open.examples.find(({ input }) => input.generator === 'vfx.generate')
	// The page takes no setting: the sentence is left to the user, and the answer says so.
	assert.deepEqual(
		page.output.warnings.map(({ code }) => code),
		['page.login_required', 'page.not_filled']
	)
	const { tab } = tool('studio_open').input.properties
	assert.doesNotMatch(tab.description, /visual effect: none/)
	assert.doesNotMatch(tab['x-fr'], /effet visuel : aucun/)

	const { sections } = contract.guides.find(({ id }) => id === 'studio')
	const { text } = sections.find(({ id }) => id === 'a-visual-effect')
	for (const said of [text.en, text.fr]) {
		for (const named of ['vfx.generate', 'vfx.edit', 'editor', 'source', 'succeeded'])
			assert.ok(said.includes(`\`${named}\``), named)
		// What the studio tells its page, an agent never sees: it reads the job.
		assert.ok(!said.includes('`saved`'))
	}
	// One save: the version comes with its settings, and a refused one makes nothing. Its file may still fail later.
	assert.match(text.en, /`succeeded`: the new version exists, its settings included/)
	assert.match(text.fr, /`succeeded` : la nouvelle version existe, réglages compris/)
	assert.match(text.en, /refused.*makes nothing.*stays open.*`asset_get`.*`ready`.*`failed`/s)
	assert.match(text.fr, /refusé.*ne crée rien.*reste ouvert.*`asset_get`.*`ready`.*`failed`/s)
	for (const said of [text.en, text.fr])
		assert.doesNotMatch(
			said,
			/ask the user whether|demander à l'utilisateur si|does not show|ne les montre pas/
		)
	for (const { text: other } of sections) {
		assert.doesNotMatch(other.en, /visual effect has no tab/)
		assert.doesNotMatch(other.fr, /effet visuel n'a pas d'onglet/)
	}
})

test('an effect of the user is imported: the category is named where a file is sent', () => {
	assert.match(contract.shapes['upload/category'].description, /\bvfx\b/)
	const { skill, sections } = contract.guides.find(({ id }) => id === 'import')
	assert.match(skill.description, /visual effect/)
	assert.ok(sections.some(({ text }) => /`vfx`/.test(text.en) && /`vfx`/.test(text.fr)))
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
	for (const code of ['asset.media_not_found', 'asset.media_limit', 'asset.media_video_url'])
		assert.ok(errors.includes(code), code)
	const shown = inputs('asset_update').flatMap((given) => given.media ?? [])
	assert.ok(shown.some((given) => 'upload_id' in given && given.cover === true))
	assert.ok(shown.some((given) => 'video_url' in given))
	assert.ok(shown.some((given) => 'media_id' in given && 'position' in given))
	assert.ok(shown.some((given) => 'media_id' in given && given.remove === true))
})

test('asset_update says what it may do to the images: one is deleted for good, a video is added twice by two calls', () => {
	const { annotations, input, errors } = tool('asset_update')
	assert.deepEqual(
		[annotations.readOnlyHint, annotations.destructiveHint, annotations.idempotentHint],
		[false, true, false]
	)
	assert.match(input.properties.media.items.properties.remove.description, /for good/)
	// A video is never the image of the card: the refusal has its own code.
	assert.ok(errors.includes('asset.media_cover_image'))
	assert.match(fix('asset.media_cover_image').en, /^Nothing was changed.*video.*kind image/s)
	assert.match(fix('asset.media_cover_image').fr, /^Rien n'a été changé.*vidéo.*kind image/s)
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
		['assets', 'local', 'stable', 'write', 'none']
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

test('a team change that is refused says that its yes may be too old, or used already', () => {
	const { en, fr } = fix('workspace.team_changed')
	assert.match(en, /10 minutes.*already used.*team.*member_list.*without confirm.*clear yes/s)
	assert.match(fr, /10 minutes.*déjà servi.*équipe.*member_list.*sans confirm.*oui clair/s)
	const { steps } = contract.guides.find(({ id }) => id === 'team')
	assert.ok(steps.some(({ text }) => /10 minutes/.test(text.en) && /10 minutes/.test(text.fr)))
})
