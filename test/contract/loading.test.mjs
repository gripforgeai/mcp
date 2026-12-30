import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { ContractError, loadContract, toolListEntry } from '@gripforgeai/mcp-contract'
import { CONTRACT } from '#support/contract.mjs'
import { checkContractOf } from '#tools/check-contract.mjs'
import { rootFromArgs } from '#tools/lib/tree.mjs'

const contract = loadContract(CONTRACT)

test('the contract of this repository respects every rule', () => {
	assert.deepEqual(checkContractOf(rootFromArgs([])), [])
})

test('the closed lists hold what the documentation says', () => {
	assert.deepEqual(
		contract.categories.map(({ id }) => id),
		['space', 'assets', 'create', 'studios', 'jobs', 'game', 'docs']
	)
	assert.equal(contract.verbs.length, 19)
	assert.equal(contract.needs.length, 15)
	assert.deepEqual(Object.keys(contract.shapes).sort(), [
		'asset/asset',
		'error/error',
		'error/errorResult',
		'error/refusal',
		'game/buildParams',
		'game/built',
		'game/clone',
		'game/details',
		'game/game',
		'game/gitAccess',
		'game/notes',
		'game/page',
		'game/plan',
		'game/planned',
		'game/preview',
		'game/publication',
		'game/sources',
		'game/target',
		'generator/generator',
		'generator/id',
		'generator/params',
		'job/job',
		'job/jobResult',
		'media/media',
		'member/invitation',
		'member/invitationPreview',
		'member/member',
		'open/openResult',
		'open/opened',
		'open/url',
		'page/cursor',
		'page/nextCursor',
		'place/shown',
		'project/project',
		'server/backups',
		'server/download',
		'server/estimate',
		'server/logs',
		'server/machines',
		'server/settings',
		'server/settingsChange',
		'server/state',
		'server/usage',
		'spend/confirmation',
		'spend/spendResult',
		'upload/analysisId',
		'upload/analyze',
		'upload/assetId',
		'upload/category',
		'upload/fileAs',
		'upload/kind',
		'upload/licenses',
		'upload/name',
		'upload/normalFormat',
		'upload/notes',
		'upload/origin',
		'upload/tags',
		'upload/uses',
		'upload/zipPath',
		'warning/warning',
		'warning/warnings'
	])
})

test('a message is written here only for the codes that the local package gives itself', () => {
	assert.deepEqual(
		contract.errors.filter(({ message }) => message).map(({ code }) => code),
		[
			'auth.missing',
			'auth.invalid',
			'validation.failed',
			'tool.unavailable',
			'tool.local_only',
			'service.no_answer',
			'asset.file_not_downloadable',
			'upload.type_refused',
			'transfer.failed',
			'file.exists',
			'file.write_failed',
			'game.git_missing',
			'game.not_a_clone',
			'game.behind',
			'game.conflict_marks',
			'game.changes_left',
			'game.big_files_missing',
			'game_project.push_refused',
			'game.git_failed',
			'sdk.system_unsupported',
			'sdk.channel_unavailable',
			'sdk.version_unknown',
			'sdk.archive_refused',
			'sdk.disk_space',
			'sdk.folder_taken',
			'sdk.not_installed',
			'sdk.command_failed',
			'sdk.answer_cut',
			'sdk.versions_left_out',
			'studio.window_off',
			'studio.window_missing',
			'studio.display_missing',
			'studio.browser_missing',
			'studio.window_refused',
			'studio.window_failed'
		]
	)
})

test('a loaded tool has no reference left, and is listed in English only', () => {
	const tool = contract.tools.find(({ name }) => name === 'account_get')
	assert.ok(!JSON.stringify([tool.input, tool.output, contract.shapes]).includes('$ref'))
	const entry = toolListEntry(tool)
	assert.deepEqual(Object.keys(entry), [
		'name',
		'title',
		'description',
		'inputSchema',
		'outputSchema',
		'annotations'
	])
	assert.equal(entry.title, tool.title.en)
	assert.ok(!JSON.stringify(entry).includes('x-fr'))
	assert.equal(tool.output.properties.warnings.items.required.length, 3)
	assert.deepEqual(toolListEntry({ ...tool, always_load: true })._meta, {
		'anthropic/alwaysLoad': true
	})
})

test('a folder that breaks a rule does not load, and the error says where', () => {
	const folder = mkdtempSync(join(tmpdir(), 'contract-'))
	try {
		cpSync(CONTRACT, folder, { recursive: true })
		writeFileSync(join(folder, 'needs.json'), '{}')
		assert.throws(
			() => loadContract(folder),
			(error) =>
				error instanceof ContractError && /needs\.json \[schema\]/.test(error.message)
		)
	} finally {
		rmSync(folder, { recursive: true })
	}
})
