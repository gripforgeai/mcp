import assert from 'node:assert/strict'
import test from 'node:test'
import { stringify } from 'yaml'
import { checkRepo } from '#tools/check-repo.mjs'

const uses = `actions/checkout@${'a'.repeat(40)}`
const workflow = (changes = {}, job = {}) => ({
	on: { pull_request: null },
	permissions: { contents: 'read' },
	jobs: { a: { 'runs-on': 'ubuntu-24.04', steps: [{ uses }], ...job } },
	...changes
})
const run = ({
	ci = workflow(),
	publish = {},
	manifest = {},
	lock = {},
	npmrc = '',
	more = {}
} = {}) => {
	const files = {
		...more,
		'package.json': JSON.stringify(manifest),
		'.npmrc': npmrc,
		'package-lock.json': lock && JSON.stringify({ lockfileVersion: 3, ...lock }),
		'.github/workflows/ci.yml': stringify(ci),
		'.github/workflows/publish.yml':
			publish && stringify(workflow({ on: { workflow_dispatch: null }, ...publish }))
	}
	return checkRepo(
		Object.entries(files)
			.filter(([, text]) => text)
			.map(([path, text]) => ({ path, text }))
	).map(({ rule }) => rule)
}

test('a clean project passes', () => {
	assert.deepEqual(run({ manifest: { dependencies: { a: '1.2.3', b: '1.0.0-dev.0' } } }), [])
})

test('a program that installs alone has its own lock file, checked as the one of the root', () => {
	const manifest = { workspaces: ['packages/a'] }
	const own = JSON.stringify({ dependencies: { b: '1.0.0' } })
	const lock = (entry) =>
		JSON.stringify({ lockfileVersion: 3, packages: { 'node_modules/b': entry } })
	const app = (files) => run({ manifest, more: { 'packages/a/package.json': own, ...files } })
	assert.deepEqual(app({}), [])
	assert.deepEqual(app({ 'apps/b/package.json': own }), ['lock'])
	assert.deepEqual(
		app({
			'apps/b/package.json': own,
			'apps/b/package-lock.json': lock({ integrity: 'sha512-x' })
		}),
		[]
	)
	assert.deepEqual(app({ 'apps/b/package.json': own, 'apps/b/package-lock.json': lock({}) }), [
		'lock'
	])
	const withScript = lock({ integrity: 'sha512-x', hasInstallScript: true })
	assert.deepEqual(app({ 'apps/b/package.json': own, 'apps/b/package-lock.json': withScript }), [
		'install-script'
	])
	assert.deepEqual(
		app({
			'apps/b/package.json': own,
			'apps/b/package-lock.json': withScript,
			'apps/b/.npmrc': 'ignore-scripts=true\n'
		}),
		[]
	)
})

test('publishing is started by hand and by nothing else', () => {
	for (const on of [
		{ push: { tags: ['v*'] } },
		{ push: { branches: ['main'] } },
		{ push: { tags: ['v*'], branches: ['main'] } },
		{ push: { tags: ['v*'] }, workflow_dispatch: null },
		{ workflow_dispatch: null, release: { types: ['published'] } },
		{ workflow_dispatch: null, workflow_call: null },
		{ workflow_dispatch: null, schedule: [{ cron: '0 0 * * *' }] },
		{ workflow_dispatch: { inputs: { tag: { type: 'string' } } } },
		{ release: { types: ['published'] } },
		['push']
	]) {
		assert.deepEqual(run({ publish: { on } }), ['publish'], JSON.stringify(on))
	}
	assert.deepEqual(run({ publish: { on: { workflow_dispatch: null } } }), [])
	assert.deepEqual(run({ publish: null }), ['publish'])
})

test('no other workflow publishes', () => {
	assert.deepEqual(run({ ci: workflow({}, { steps: [{ run: 'npm publish' }] }) }), ['publish'])
})

test('a job only reads the code, and only publish.yml asks for an identity token', () => {
	const identity = { contents: 'read', 'id-token': 'write' }
	for (const permissions of [
		'write-all',
		'read-all',
		null,
		{ packages: 'write', 'pull-requests': 'write' },
		{ contents: 'write' },
		identity
	])
		assert.deepEqual(
			run({ ci: workflow({}, { permissions }) }),
			['permissions'],
			JSON.stringify(permissions)
		)
	assert.deepEqual(run({ ci: workflow({}, { permissions: { contents: 'read' } }) }), [])
	const publish = (permissions) => run({ publish: { jobs: workflow({}, { permissions }).jobs } })
	assert.deepEqual(publish(identity), [])
	assert.deepEqual(publish({ ...identity, packages: 'write' }), ['permissions'])
	assert.deepEqual(publish('write-all'), ['permissions'])
})

test('dependencies are exact versions', () => {
	for (const version of ['^1.2.3', '~1.2.3', '*', 'latest', 'github:a/b', '1.x']) {
		assert.deepEqual(
			run({ manifest: { devDependencies: { a: version } } }),
			['pinned'],
			version
		)
	}
})

test('nothing runs at install time', () => {
	assert.deepEqual(run({ manifest: { scripts: { prepare: 'x' } } }), ['install-script'])
	const lock = { packages: { 'node_modules/a': { integrity: 'x', hasInstallScript: true } } }
	for (const npmrc of ['', '# ignore-scripts=true', 'ignore-scripts=false'])
		assert.deepEqual(run({ lock, npmrc }), ['install-script'], npmrc)
	assert.deepEqual(run({ lock, npmrc: 'save-exact=true\nignore-scripts=true\n' }), [])
})

test('the lock file is present and complete', () => {
	assert.deepEqual(run({ lock: null }), ['lock'])
	assert.deepEqual(run({ lock: { lockfileVersion: 2 } }), ['lock'])
	assert.deepEqual(run({ lock: { packages: { 'node_modules/a': {} } } }), ['lock'])
	assert.deepEqual(run({ lock: { packages: { 'node_modules/a': { link: true } } } }), [])
})

test('Rust: a lock file, exact versions and a pinned compiler', () => {
	const cargo = (dependencies, more = {}) =>
		run({
			more: {
				'apps/a/Cargo.toml': `[package]\nname = "a"\nversion = "0.1.0"\n\n${dependencies}`,
				'apps/a/Cargo.lock': 'version = 4',
				'apps/a/rust-toolchain.toml': '[toolchain]\nchannel = "1.99.0"\n',
				...more
			}
		})
	const table =
		'[dependencies]\na = "=1.2.3"\nb = { version = "=1.2.3", features = [\n\t"x",\n] }\n'
	assert.deepEqual(cargo(table), [])
	assert.deepEqual(cargo(`${table}c = "1.2.3"`), ['pinned'])
	assert.deepEqual(cargo(`${table}\n[dev-dependencies]\nc = { version = "^1" }`), ['pinned'])
	assert.deepEqual(cargo('[target.\'cfg(unix)\'.dependencies]\nc = { git = "x" }\n'), ['pinned'])
	assert.deepEqual(cargo(table, { 'apps/a/Cargo.lock': '' }), ['lock'])
	const channel = '[toolchain]\nchannel = "stable"\n'
	assert.deepEqual(cargo(table, { 'apps/a/rust-toolchain.toml': channel }), ['pinned'])
})

test('actions are pinned by commit and runners are hosted by GitHub', () => {
	const steps = [{ uses: 'actions/checkout@v4' }]
	assert.deepEqual(run({ ci: workflow({}, { steps }) }), ['pinned'])
	assert.deepEqual(run({ ci: workflow({}, { 'runs-on': 'self-hosted' }) }), ['runner'])
	assert.deepEqual(run({ ci: workflow({}, { 'runs-on': ['ubuntu-24.04', 'x'] }) }), ['runner'])
	const several = (matrix) =>
		run({ ci: workflow({}, { 'runs-on': '${{ matrix.os }}', strategy: { matrix } }) })
	assert.deepEqual(several({ os: ['ubuntu-24.04', 'windows-2025'] }), [])
	assert.deepEqual(several({ os: ['ubuntu-24.04', 'x'] }), ['runner'])
	assert.deepEqual(several({ os: ['ubuntu-24.04'], include: [{ os: 'x' }] }), ['runner'])
	assert.deepEqual(several({}), ['runner'])
})

test('workflows use no secret, no wide permission, no pull_request_target', () => {
	const steps = [{ run: 'x', env: { A: ['${{ secrets', 'A }}'].join('.') } }]
	assert.deepEqual(run({ ci: workflow({}, { steps }) }), ['secret'])
	assert.deepEqual(run({ ci: workflow({ permissions: 'write-all' }) }), ['permissions'])
	assert.deepEqual(run({ ci: workflow({ on: { pull_request_target: null } }) }), ['trigger'])
})
