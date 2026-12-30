// Guard of the project hygiene: pinned dependencies, lock file, workflows without secrets, and a
// single way to publish (publish.yml, started by hand).
import { isDeepStrictEqual } from 'node:util'
import { parse } from 'yaml'
import { isMain, report } from './lib/report.mjs'
import { readTree, rootFromArgs } from './lib/tree.mjs'

/** @typedef {import('./lib/report.mjs').Finding} Finding */

const PUBLISH_WORKFLOW = '.github/workflows/publish.yml'
/** By hand only. The workflow itself refuses to run on anything but a `v*` tag. */
const PUBLISH_TRIGGER = { workflow_dispatch: null }
const EXACT_VERSION = /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/
const PINNED_ACTION = /^[\w.-]+\/[\w./-]+@[0-9a-f]{40}$/
const HOSTED_RUNNER = /^(?:ubuntu|windows|macos)-[\w.]+$/
const DEPENDENCY_FIELDS = [
	'dependencies',
	'devDependencies',
	'optionalDependencies',
	'peerDependencies'
]
const INSTALL_SCRIPTS = ['preinstall', 'install', 'postinstall', 'prepare']

function checkManifests(texts, add) {
	for (const [path, text] of texts) {
		if (!/(?:^|\/)package\.json$/.test(path)) continue
		const manifest = JSON.parse(text)
		for (const field of DEPENDENCY_FIELDS) {
			for (const [name, version] of Object.entries(manifest[field] ?? {})) {
				if (!EXACT_VERSION.test(version))
					add(path, 'pinned', `${field}.${name} must be an exact version`)
			}
		}
		for (const script of INSTALL_SCRIPTS) {
			if (manifest.scripts?.[script])
				add(path, 'install-script', `no "${script}" script: installing must run nothing`)
		}
	}
}

function checkLock(texts, add) {
	if (!texts.has('package-lock.json')) add('package-lock.json', 'lock', 'missing')
	const scriptsAreIgnored = (folder) =>
		/^ignore-scripts\s*=\s*true\s*$/m.test(texts.get(`${folder}.npmrc`) ?? '')
	// The one of the root, and the one of each program that installs alone, next to its package.json.
	for (const [file, text] of texts) {
		if (!/(?:^|\/)package-lock\.json$/.test(file)) continue
		const folder = file.slice(0, -'package-lock.json'.length)
		const { lockfileVersion, packages = {} } = JSON.parse(text)
		if (lockfileVersion !== 3) add(file, 'lock', 'lockfileVersion must be 3')
		for (const [path, entry] of Object.entries(packages)) {
			if (path.includes('node_modules/') && !entry.link && !entry.integrity)
				add(file, 'lock', `${path} has no integrity`)
			if (entry.hasInstallScript && !scriptsAreIgnored(folder))
				add(
					file,
					'install-script',
					`${path} has one: set ignore-scripts=true in ${folder}.npmrc`
				)
		}
	}
	// A package.json outside of the workspaces of the root installs alone: it needs its own lock file.
	const workspaces = JSON.parse(texts.get('package.json') ?? '{}').workspaces ?? []
	for (const file of texts.keys()) {
		const folder = /^(.+)\/package\.json$/.exec(file)?.[1]
		if (!folder || workspaces.includes(folder)) continue
		const { dependencies, devDependencies } = JSON.parse(texts.get(file))
		if ((dependencies || devDependencies) && !texts.has(`${folder}/package-lock.json`))
			add(`${folder}/package-lock.json`, 'lock', 'missing')
	}
}

/** Rust: each program has its lock file, exact versions and a pinned compiler. */
function checkCargo(texts, add) {
	for (const [path, text] of texts) {
		if (!/(?:^|\/)Cargo\.toml$/.test(path)) continue
		const folder = path.slice(0, -'Cargo.toml'.length)
		if (!texts.has(`${folder}Cargo.lock`)) add(`${folder}Cargo.lock`, 'lock', 'missing')
		const compiler = texts.get(`${folder}rust-toolchain.toml`) ?? ''
		if (!/^channel = "\d+\.\d+\.\d+"$/m.test(compiler))
			add(`${folder}rust-toolchain.toml`, 'pinned', 'the compiler must have an exact version')
		let table = ''
		for (const line of text.split('\n')) {
			table = line.match(/^\[(.+)\]$/)?.[1] ?? table
			const [, name, value] = line.match(/^([\w-]+)\s*=\s*(.*)$/) ?? []
			if (!name || !/(?:^|[.-])dependencies(?:\.|$)/.test(table)) continue
			const version = value.match(/^"([^"]*)"|\bversion\s*=\s*"([^"]*)"/)
			if (!/^=\d+\.\d+\.\d+$/.test(version?.[1] ?? version?.[2] ?? ''))
				add(
					path,
					'pinned',
					`${table}: ${name} must have an exact version on its line, such as "=1.2.3"`
				)
		}
	}
}

/** Allow list: reading the code, and the identity token in the publishing workflow. */
function jobPermissionsAreAllowed(path, permissions) {
	if (permissions === undefined) return true
	if (!permissions || typeof permissions !== 'object') return false
	return Object.entries(permissions).every(
		([scope, access]) =>
			(scope === 'contents' && access === 'read') ||
			(scope === 'id-token' && access === 'write' && path === PUBLISH_WORKFLOW)
	)
}

/** The runner of a job, or the ones of the list of its matrix that it names. */
function runnersOf({ 'runs-on': runner, strategy }) {
	const name = /^\$\{\{ matrix\.(\w+) \}\}$/.exec(runner)?.[1]
	const list = name && !strategy?.matrix?.include && strategy?.matrix?.[name]
	return Array.isArray(list) && list.length ? list : [runner]
}

function checkJob(path, name, job, add) {
	const runners = JSON.stringify(job['runs-on'] ?? null)
	if (!runnersOf(job).every((runner) => HOSTED_RUNNER.test(runner)))
		add(path, 'runner', `${name}: runs-on must be a GitHub-hosted runner, not ${runners}`)
	if (!jobPermissionsAreAllowed(path, job.permissions))
		add(
			path,
			'permissions',
			`${name}: a job may only read the code; publish.yml may also ask for an identity token`
		)
	for (const uses of [job.uses, ...(job.steps ?? []).map((step) => step.uses)]) {
		if (uses && !uses.startsWith('./') && !PINNED_ACTION.test(uses))
			add(path, 'pinned', `${name}: an action must be pinned by its full commit`)
	}
}

function checkWorkflows(texts, add) {
	for (const [path, text] of texts) {
		if (!/^\.github\/workflows\/.+\.ya?ml$/.test(path)) continue
		const workflow = parse(text)
		if (/\bsecrets\b/.test(JSON.stringify(workflow)))
			add(path, 'secret', 'workflows use no secret')
		if (!isDeepStrictEqual(workflow.permissions, { contents: 'read' }))
			add(path, 'permissions', 'top-level permissions must be exactly "contents: read"')
		if (JSON.stringify(workflow.on ?? null).includes('pull_request_target'))
			add(path, 'trigger', 'pull_request_target is not allowed')
		for (const [name, job] of Object.entries(workflow.jobs ?? {}))
			checkJob(path, name, job, add)
		if (path === PUBLISH_WORKFLOW) {
			if (!isDeepStrictEqual(workflow.on, PUBLISH_TRIGGER))
				add(
					path,
					'publish',
					'publishing is started by hand (workflow_dispatch) and by nothing else'
				)
		} else if (/\bpublish\b/.test(JSON.stringify(workflow))) {
			add(path, 'publish', 'only publish.yml may publish')
		}
	}
	if (!texts.has(PUBLISH_WORKFLOW)) add(PUBLISH_WORKFLOW, 'publish', 'missing')
}

/**
 * @param {import('./lib/tree.mjs').RepoFile[]} files
 * @returns {Finding[]}
 */
export function checkRepo(files) {
	/** @type {Finding[]} */
	const findings = []
	const add = (file, rule, message) => findings.push({ file, rule, message })
	const texts = new Map(files.map(({ path, text }) => [path, text ?? '']))
	checkManifests(texts, add)
	checkLock(texts, add)
	checkCargo(texts, add)
	checkWorkflows(texts, add)
	return findings
}

if (isMain(import.meta)) report('check-repo', checkRepo(readTree(rootFromArgs())))
