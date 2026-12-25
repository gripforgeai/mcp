// The first steps of publish.yml, run here as GitHub runs them: they decide what may be published.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { parse } from 'yaml'
import { rootFromArgs } from '#tools/lib/tree.mjs'

const { jobs } = parse(
	readFileSync(join(rootFromArgs([]), '.github/workflows/publish.yml'), 'utf8')
)
const { steps } = jobs.verify

/** @param {string} name of the step */
function runStep(name, env, cwd = tmpdir()) {
	const { run } = steps.find((step) => step.name === name)
	const { status, stdout } = spawnSync('bash', ['-e', '-c', run], {
		cwd,
		env: { ...process.env, ...env },
		encoding: 'utf8'
	})
	return { status, stdout }
}

test('it runs on a v* tag, and says so on anything else', () => {
	const name = 'It was started on a v* tag'
	assert.equal(steps[0].name, name, 'nothing comes before this check')
	assert.deepEqual(runStep(name, { GITHUB_REF: 'refs/tags/v1.2.3' }), { status: 0, stdout: '' })
	for (const ref of ['refs/heads/main', 'refs/heads/v1.2.3', 'refs/tags/1.2.3', '']) {
		const { status, stdout } = runStep(name, { GITHUB_REF: ref })
		assert.equal(status, 1, ref)
		assert.match(stdout, /^::error::.*v\* tag/)
	}
})

test('the tag must be on main', (t) => {
	const cwd = mkdtempSync(join(tmpdir(), 'gripforge-publish-'))
	t.after(() => rmSync(cwd, { recursive: true, force: true }))
	const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
	const author = ['-c', 'user.name=test', '-c', 'user.email=', '-c', 'commit.gpgsign=false']
	const commit = () => {
		git(...author, 'commit', '--quiet', '--allow-empty', '-m', 'x')
		return git('rev-parse', 'HEAD')
	}
	git('init', '--quiet')
	const inside = commit()
	git('update-ref', 'refs/remotes/origin/main', commit())
	const outside = commit()
	const run = (sha) => runStep('The tag is on main', { GITHUB_SHA: sha }, cwd)
	assert.deepEqual(run(inside), { status: 0, stdout: '' })
	const { status, stdout } = run(outside)
	assert.equal(status, 1)
	assert.match(stdout, /^::error::.*main/)
})

test('nothing is published before the checks, and the registry comes after npm', () => {
	assert.deepEqual(Object.keys(jobs), ['verify', 'npm', 'registry'])
	assert.equal(jobs.npm.needs, 'verify')
	assert.equal(jobs.registry.needs, 'npm')
	const commands = steps.map(({ run }) => run).filter(Boolean)
	assert.ok(commands.includes('node tools/check-release.mjs "$GITHUB_REF_NAME"'))
	assert.ok(commands.includes('npm run check'))
})
