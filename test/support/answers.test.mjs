import assert from 'node:assert/strict'
import test from 'node:test'
import { answerChecker } from '#support/answers.mjs'
import { readManifest } from '#support/fake-backend/index.mjs'

const check = answerChecker(readManifest())
const JOB = { id: 'imp_1', kind: 'import', status: 'succeeded', progress: 100 }
const ASSET = { asset_id: 'a', version: 1, name: 'Well', category: '3d' }
const WARNING = { code: 'a.b', message: 'A.', how_to_fix: 'Nothing.' }

test('an answer in the form of the contract is accepted', () => {
	check('asset_upload', {
		job: { ...JOB, result: { assets: [ASSET] }, next: { tool: 'job_get', args: {} } },
		warnings: [WARNING]
	})
})

for (const [name, { job, warnings = [] }, problem] of [
	['the result of a job', { job: { result: { asset: 'typo' } } }, /\/job\/result/],
	['the next call of a job', { job: { next: { outil: 'x' } } }, /\/job\/next/],
	['a warning', { warnings: [{ code: 'a.b', message: 'A.' }] }, /\/warnings\/0 .*how_to_fix/]
])
	test(`${name} is checked whole, even where tools/list sends a short form`, () => {
		const answer = { job: { ...JOB, ...job }, warnings }
		assert.throws(() => check('asset_upload', answer), problem)
	})

test('a tool that the manifest does not have is not taken for a right answer', () => {
	assert.throws(() => check('nothing_get', {}), /nothing_get/)
})
