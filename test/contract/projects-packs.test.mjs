// Projects of "My assets" and packs, as this repository declares them: sorting, writing a pack, what a pack hides.
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadContract } from '@gripforgeai/mcp-contract'
import { CONTRACT } from '#support/contract.mjs'

const contract = loadContract(CONTRACT)
const { tools } = contract
const tool = (searched) => tools.find(({ name }) => name === searched)
const fix = (searched) => contract.errors.find(({ code }) => code === searched).how_to_fix
const inputs = (name) => tool(name).examples.map(({ input }) => input)
const PROJECT_TOOLS = ['project_list', 'project_save', 'project_delete']
const NEW_TOOLS = [...PROJECT_TOOLS, 'pack_save']

test('projects and packs have their own tools, one per gesture, planned until they are served', () => {
	const { objects } = contract.categories.find(({ id }) => id === 'assets')
	assert.ok(objects.includes('project') && objects.includes('pack'))
	const save = contract.verbs.find(({ id }) => id === 'save')
	assert.deepEqual([save.readOnlyHint, save.destructiveHint], [false, false])
	for (const name of NEW_TOOLS) {
		const { category, availability, runs, cost, long, always_load: always } = tool(name)
		assert.deepEqual(
			[category, availability, runs, cost, long, always],
			['assets', 'planned', 'hosted', 'free', 'none', false],
			name
		)
	}
	assert.deepEqual(
		NEW_TOOLS.map((name) => tool(name).access.scope),
		['read', 'write', 'delete', 'write']
	)
})

test('a project sorts assets and is never taken for a game', () => {
	for (const name of PROJECT_TOOLS) {
		const { description, reflects } = tool(name)
		assert.match(description.en, /"My assets"/, name)
		assert.match(description.fr, /« Mes assets »/, name)
		assert.deepEqual(
			reflects.map(({ page }) => page),
			['assets'],
			name
		)
	}
	assert.match(tool('project_list').description.en, /not games/)
	assert.match(tool('project_list').description.fr, /pas des jeux/)
	assert.match(tool('project_save').description.en, /Not a game/)
})

test('project_list reads page by page, and names what a project is read with', () => {
	const { input, output, examples } = tool('project_list')
	assert.deepEqual(Object.keys(input.properties), ['cursor'])
	assert.deepEqual(output.required, ['projects', 'total', 'next_cursor', 'warnings'])
	assert.deepEqual(output.properties.projects.items.required, [
		...['project_id', 'name', 'theme_asset_id']
	])
	// A theme of another space is not named: one key, one space.
	assert.match(output.properties.projects.items.properties.theme_asset_id.description, /Null/)
	assert.ok(examples.length > 0)
})

test('project_save creates, renames, sets the theme and sorts assets, and says where each asset was', () => {
	const { input, output, description, errors } = tool('project_save')
	assert.deepEqual(input.required, [])
	assert.deepEqual(Object.keys(input.properties), [
		...['project_id', 'name', 'theme_asset_id', 'asset_ids']
	])
	assert.match(input.properties.project_id.description, /Left out: a new project/)
	assert.match(input.properties.project_id.description, /"none"/)
	assert.deepEqual(input.properties.theme_asset_id.type, ['string', 'null'])
	assert.deepEqual(
		[input.properties.asset_ids.minItems, input.properties.asset_ids.maxItems],
		[1, 500]
	)
	// Nothing is half done: an unknown asset leaves no empty project behind.
	assert.match(input.properties.asset_ids.description, /before anything is written/)
	assert.deepEqual(output.required, ['project', 'moved', 'warnings'])
	assert.deepEqual(output.properties.moved.items.required, ['from_project_id', 'asset_ids'])
	assert.deepEqual(output.properties.moved.items.properties.from_project_id.type, [
		...['string', 'null']
	])
	for (const text of [description.en, description.fr])
		assert.match(text, /a clear yes from the user|un oui clair de l'utilisateur/)
	for (const code of ['asset.not_found', 'asset.asset_project_not_found'])
		assert.ok(errors.includes(code), code)
	// Each way has its example: create, rename, theme, sort, take out.
	const shown = inputs('project_save')
	assert.ok(shown.some((given) => !('project_id' in given) && 'name' in given))
	assert.ok(shown.some((given) => 'project_id' in given && 'name' in given))
	assert.ok(shown.some((given) => 'theme_asset_id' in given))
	assert.ok(shown.some((given) => given.project_id === 'none' && 'asset_ids' in given))
	assert.ok(shown.some((given) => given.project_id !== 'none' && 'asset_ids' in given))
})

test('moving an asset may block a pack: the warning names the packs, and an example of project_save shows it', () => {
	const blocked = fix('asset.pack_blocked')
	assert.match(blocked.en, /\{packs\}/)
	assert.match(blocked.fr, /\{packs\}/)
	assert.match(blocked.en, /project_save/)
	const { examples } = tool('project_save')
	// "$any" is a text: only a list that is written out shows where the assets were.
	const shown = examples.filter(({ output }) => Array.isArray(output.moved))
	assert.ok(shown.some(({ output }) => output.moved.length > 0))
	for (const { id, output } of shown)
		for (const { from_project_id: from, asset_ids: ids } of output.moved) {
			assert.ok(from === null || typeof from === 'string', id)
			assert.ok(Array.isArray(ids) && ids.length > 0, id)
		}
	// The item of a pack that leaves the project of the pack: the answer says where it was, and names the code.
	const [left] = examples.filter(({ id }) => id === 'take-out-of-pack')
	assert.deepEqual(left.input, { project_id: 'none', asset_ids: ['$fixture.packItem'] })
	assert.deepEqual(left.output.moved, [
		{ from_project_id: '$fixture.project', asset_ids: ['$fixture.packItem'] }
	])
	assert.deepEqual(
		left.output.warnings.map(({ code }) => code),
		['asset.pack_blocked']
	)
	for (const text of [left.title.en, left.title.fr]) assert.match(text, /said yes|a dit oui/)
})

test('project_delete deletes in two steps, needs the scope delete, and never deletes an asset', () => {
	const { access, annotations, input, output, description, examples, errors } =
		tool('project_delete')
	assert.equal(access.scope, 'delete')
	assert.deepEqual(
		[annotations.readOnlyHint, annotations.destructiveHint, annotations.idempotentHint],
		[false, true, false]
	)
	assert.deepEqual(input.required, ['project_id'])
	assert.deepEqual(Object.keys(input.properties), ['project_id', 'confirm'])
	assert.deepEqual(
		[input.properties.confirm.type, input.properties.confirm.minLength],
		['string', 1]
	)
	assert.match(input.properties.confirm.description, /^Left out: a preview/)
	assert.match(description.en, /without confirm, nothing is deleted/)
	assert.match(description.fr, /sans confirm, rien n'est supprimé/)
	assert.match(description.en, /assets are not deleted/)
	assert.match(description.fr, /assets ne sont pas supprimés/)
	for (const text of [description.en, description.fr])
		assert.match(text, /a clear yes from the user|un oui clair de l'utilisateur/)
	assert.deepEqual(output.required, [
		...['deleted', 'project', 'released', 'released_total', 'blocked_packs'],
		...['confirm', 'warnings']
	])
	const previews = examples.filter(({ input: given }) => !('confirm' in given))
	const done = examples.filter(({ input: given }) => 'confirm' in given)
	assert.ok(previews.length > 0 && done.length > 0)
	for (const { id, output: shown } of previews) {
		assert.equal(shown.deleted, false, id)
		assert.notEqual(shown.confirm, null, id)
	}
	for (const { id, output: shown } of done)
		assert.deepEqual([shown.deleted, shown.confirm], [true, null], id)
	for (const code of ['asset.asset_project_not_found', 'asset.delete_changed'])
		assert.ok(errors.includes(code), code)
	assert.ok(!errors.some((code) => code.startsWith('disk_usage.')))
	// asset_delete keeps its own targets: a project is not one of them.
	assert.deepEqual(tool('asset_delete').input.properties.target.enum, [
		...['version', 'old_versions', 'original', 'asset']
	])
})

test('asset_search filters by project, says the project of each asset, and has the seven orders of the site', () => {
	const { input, output } = tool('asset_search')
	assert.match(input.properties.project_id.description, /"none"/)
	assert.match(input.properties.project_id.description, /Only with scope mine/)
	assert.deepEqual(input.properties.order.enum, [
		...['recent', 'oldest', 'updated', 'name', 'name_desc', 'kind', 'size', 'status', 'popular']
	])
	assert.deepEqual(output.properties.assets.items.properties.project_id.type, ['string', 'null'])
	const shown = inputs('asset_search')
	assert.ok(shown.some((given) => given.project_id === '$fixture.project'))
	assert.ok(shown.some((given) => given.project_id === 'none'))
	assert.ok(shown.some((given) => given.order === 'size'))
})

test('asset_get gives the project of an asset, and what a pack must be written from', () => {
	const { output, examples, description } = tool('asset_get')
	const { project_id: project, pack_version_id: read, pack_items: items } = output.properties
	assert.deepEqual(project.type, ['string', 'null'])
	assert.deepEqual(read.type, ['string', 'null'])
	// The id of the content read, not a number: a number may be used again.
	assert.match(read.description, /base_version_id/)
	assert.deepEqual(items.items.properties.latest_version.type, ['integer', 'null'])
	assert.deepEqual(items.items.properties.published.type, 'boolean')
	const [pack] = examples.filter(({ id }) => id === 'pack')
	assert.ok('pack_version_id' in pack.output && 'project_id' in pack.output)
	assert.deepEqual(Object.keys(pack.output.pack_items[0]).slice(-2), [
		...['latest_version', 'published']
	])
	// Reading the current version of a pack that has a later one would start from an old content.
	assert.match(fix('asset.pack_version_old').en, /latest version.*asset_get.*version/s)
	assert.ok([...description.en].length <= 400 && [...description.fr].length <= 400)
})

test('asset_add copies a community asset into a project, or an asset of the user', () => {
	const { input, output, description, errors } = tool('asset_add')
	assert.deepEqual(input.required, [])
	for (const name of ['community_id', 'asset_id'])
		assert.match(input.properties[name].description, /Give either community_id or asset_id/)
	assert.match(input.properties.name.description, /Not with asset_id/)
	assert.match(input.properties.project_id.description, /Left out: no project/)
	assert.deepEqual(output.properties.project_id.type, ['string', 'null'])
	// What a copy leaves behind is told.
	assert.match(description.en, /description.*images.*publication/s)
	for (const code of ['asset.not_found', 'asset.asset_project_not_found', 'asset.pack_copy'])
		assert.ok(errors.includes(code), code)
	assert.match(fix('asset.pack_copy').en, /^Nothing was copied/)
	assert.match(fix('asset.pack_copy').fr, /^Rien n'a été copié/)
	assert.match(fix('asset.pack_copy').en, /pack_save.*project_save/s)
	const shown = inputs('asset_add')
	assert.ok(shown.some((given) => 'community_id' in given && 'project_id' in given))
	assert.ok(shown.some((given) => 'asset_id' in given))
})

test('pack_save writes the whole content of a pack, from the version that was read', () => {
	const { input, output, description, examples } = tool('pack_save')
	assert.deepEqual(input.required, ['items'])
	assert.deepEqual(Object.keys(input.properties), [
		...['pack_id', 'base_version_id', 'name', 'items']
	])
	const { items } = input.properties
	assert.deepEqual([items.minItems, items.maxItems], [1, 200])
	// version is always given: null means the latest ready one, so that nothing is updated by oversight.
	assert.deepEqual(items.items.required, ['asset_id', 'version'])
	assert.deepEqual(items.items.properties.version.type, ['integer', 'null'])
	assert.match(items.items.properties.version.description, /null: the latest ready one/)
	// An id, never a number: a number may be used again once a version is deleted.
	assert.equal(input.properties.base_version_id.type, 'string')
	assert.match(input.properties.base_version_id.description, /pack_version_id/)
	assert.ok(!('make_current' in input.properties))
	assert.deepEqual(output.required, [
		...['asset', 'pack_version_id', 'is_current', 'project_id', 'warnings']
	])
	assert.match(description.en, /pack_version_id/)
	assert.match(description.en, /asset_update/)
	assert.match(description.fr, /asset_update/)
	assert.ok([...description.en].length <= 400 && [...description.fr].length <= 400)
	const created = examples.filter(({ input: given }) => !('pack_id' in given))
	const changed = examples.filter(({ input: given }) => 'pack_id' in given)
	assert.ok(created.length > 0 && changed.length > 0)
	for (const { id, input: given } of created) assert.ok('name' in given, id)
	for (const { id, input: given, output: shown } of changed) {
		assert.ok('base_version_id' in given && !('name' in given), id)
		// Like the site: the version written to an existing pack does not become the current one.
		assert.equal(shown.is_current, false, id)
	}
	const versions = examples.flatMap(({ input: given }) => given.items.map((item) => item.version))
	assert.ok(versions.includes(null) && versions.some((version) => Number.isInteger(version)))
})

test('a pack refused says that nothing was written, and what to do', () => {
	const { errors } = tool('pack_save')
	const codes = [
		...['asset.pack_changed', 'asset.pack_project_mismatch', 'asset.pack_version_invalid'],
		...['asset.pack_nested', 'asset.pack_item_not_found', 'asset.not_a_pack']
	]
	for (const code of codes) {
		assert.ok(errors.includes(code), code)
		assert.match(fix(code).en, /^Nothing was written/, code)
		assert.match(fix(code).fr, /^Rien n'a été écrit/, code)
	}
	assert.match(fix('asset.pack_changed').en, /asset_get.*number of the latest version/s)
	// Moving is not the only way out: an asset used elsewhere is copied instead.
	assert.match(fix('asset.pack_project_mismatch').en, /project_save.*asset_add/s)
	assert.match(fix('asset.pack_item_not_found').en, /asset_add/)
	// A pack has no file: a storage over its limit does not stop it.
	assert.ok(!errors.some((code) => code.startsWith('disk_usage.')))
})

test('what nobody else will see in a published pack is told before the yes, and after', () => {
	const { description } = tool('asset_publish')
	assert.match(description.en, /Pack: tell them the items nobody else will see/)
	assert.match(description.fr, /Pack : dire d'abord les éléments que nul autre ne verra/)
	// Which field says it is in the recipe that the description sends to.
	const [, asked] = contract.guides.find(({ id }) => id === 'publish').steps
	assert.match(asked.text.en, /those whose `published` is false in `pack_items`/)
	assert.match(asked.text.fr, /ceux dont `published` vaut false dans `pack_items`/)
	assert.ok([...description.en].length <= 400 && [...description.fr].length <= 400)
	for (const code of ['asset.pack_items_unpublished', 'asset.pack_items_private']) {
		assert.match(fix(code).en, /\{count\}/, code)
		assert.match(fix(code).fr, /\{count\}/, code)
	}
	assert.match(fix('asset.pack_items_dropped').en, /\{count\}.*deleted/s)
})

test('no text sends an agent to the site for the content of a pack any more', () => {
	for (const name of ['asset_update', 'upload_finish', 'asset_upload']) {
		const text = JSON.stringify(tool(name))
		assert.doesNotMatch(text, /packs: on the site|packs : sur le site/i, name)
	}
	assert.match(tool('asset_update').description.en, /pack_save/)
	assert.match(tool('asset_update').description.fr, /pack_save/)
	assert.match(fix('asset.pack_route').en, /pack_save/)
	assert.doesNotMatch(fix('asset.pack_route').en, /on the site/)
	assert.doesNotMatch(fix('asset.pack_route').fr, /sur le site/)
})

test('a version that a pack holds is freed with pack_save, not on the site', () => {
	const { en, fr } = fix('asset.version_in_use')
	assert.match(en, /^Nothing was deleted/)
	assert.match(fr, /^Rien n'a été supprimé/)
	// The version that pack_save writes is not current: the old one, which still holds the version of the asset, is, and
	// asset_delete never takes off a current version. So three steps, and the user accepts the second.
	assert.match(
		en,
		/A pack: pack_save.*user accepts.*asset_update.*current_version.*asset_delete/s
	)
	assert.match(
		fr,
		/Un pack : pack_save.*utilisateur accepte.*asset_update.*current_version.*asset_delete/s
	)
	// Only what no tool changes is left to the site.
	assert.match(en, /A HUD: [^.]*on the site\.$/)
	assert.match(fr, /Un HUD : [^.]*sur le site\.$/)
	assert.doesNotMatch(en, /what uses it first, on the site/)
	assert.doesNotMatch(fr, /ce qui l'utilise, sur le site/)
	assert.ok(tool('asset_delete').errors.includes('asset.version_in_use'))
})

test('after a lost answer, projects and packs are read again before anything is called again', () => {
	for (const name of ['project_save', 'project_delete', 'pack_save'])
		assert.ok(tool(name).errors.includes('tool.outcome_unknown'), name)
	assert.match(fix('tool.outcome_unknown').en, /project_list/)
	assert.match(fix('tool.outcome_unknown').fr, /project_list/)
})

test('an example is played alone, on test data that say where the assets are: in no project, or in the project of a pack', () => {
	const schema = JSON.parse(readFileSync(join(CONTRACT, 'schema', 'tool.schema.json'), 'utf8'))
	const { given } = schema.properties.examples.items.properties
	// Two examples may start from the same pack, and one may delete what another reads.
	assert.match(given.description, /alone.*never sees what another wrote/s)
	const sets = (name) =>
		Object.fromEntries(tool(name).examples.map((example) => [example.id, example]))
	// A pack only takes assets of one same project: its examples start from assets that are in one.
	for (const { id, given: set, output } of tool('pack_save').examples) {
		assert.equal(set, 'project', id)
		assert.equal(output.project_id, '$fixture.project', id)
	}
	const save = sets('project_save')
	// In "minimal" the assets are in no project: sorting them says that they come from none.
	for (const [id, ids] of [
		['create', ['$fixture.asset3d', '$fixture.texture']],
		['sort', ['$fixture.asset3d']]
	]) {
		assert.equal(save[id].given, 'minimal', id)
		assert.deepEqual(save[id].output.moved, [{ from_project_id: null, asset_ids: ids }], id)
		assert.deepEqual(save[id].output.warnings, [], id)
	}
	// Taking an asset out only shows something when it is in a project.
	for (const id of ['take-out', 'take-out-of-pack']) assert.equal(save[id].given, 'project', id)
	assert.deepEqual(save['take-out'].output.moved, [
		{ from_project_id: '$fixture.project', asset_ids: ['$fixture.asset3d'] }
	])
	for (const language of ['Test data of the examples', 'Données de test des exemples'])
		assert.ok(
			readFileSync(join(CONTRACT, 'tools', 'assets', 'README.md'), 'utf8').includes(language)
		)
})

test('the README of the assets names the tools that are planned, and the three steps that free a version', () => {
	const readme = readFileSync(join(CONTRACT, 'tools', 'assets', 'README.md'), 'utf8')
	assert.doesNotMatch(readme, /All three tools are planned|Les trois outils sont prévus/)
	assert.match(readme, /`project_list`, `project_save` and `project_delete` are planned/)
	assert.match(readme, /`project_list`, `project_save` et `project_delete` sont prévus/)
	assert.match(
		readme,
		/To free it:.*`pack_save`.*`asset_update`.*`current_version`.*`asset_delete`/s
	)
	assert.match(
		readme,
		/Pour la\s+libérer :.*`pack_save`.*`asset_update`.*`current_version`.*`asset_delete`/s
	)
})

test('an example writes null where its test data say so: a server replays "$any" as a value that is there', () => {
	const sets = (name) =>
		Object.fromEntries(tool(name).examples.map((example) => [example.id, example]))
	const [get, search, save, remove] = [
		'asset_get',
		'asset_search',
		'project_save',
		'project_delete'
	].map(sets)
	// In "minimal" no asset is in a project, and the project has no theme and no asset.
	for (const id of ['my-model', 'compressed']) assert.equal(get[id].output.project_id, null, id)
	for (const id of ['my-models', 'proposed-images'])
		assert.equal(search[id].output.assets[0].project_id, null, id)
	for (const id of ['in-project', 'no-project'])
		assert.equal(search[id].output.next_cursor, null, id)
	for (const id of ['rename', 'sort'])
		assert.equal(save[id].output.project.theme_asset_id, null, id)
	for (const id of ['preview', 'confirmed'])
		assert.equal(remove[id].output.project.theme_asset_id, null, id)
	// A pack only holds assets of one project: its example starts from the data that have one.
	assert.equal(get.pack.given, 'project')
	assert.equal(get.pack.output.project_id, '$fixture.project')
	assert.deepEqual(get.pack.output.warnings, [])
})
