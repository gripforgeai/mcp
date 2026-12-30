// game_sync: the real Git of the computer, and a repository served as GripForge serves it. The tool is in preview: the
// program lists it with the tools of the server, so it is called here from a manifest where it is served.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import test from 'node:test'
import { contractFailure, createHttpClient } from '@gripforgeai/mcp-core'
import { createLocalTools } from '#mcp/local/index.js'
import { answerChecker } from '#support/answers.mjs'
import { readManifest } from '#support/fake-backend/index.mjs'
import { fakeLfs, folderFor, git, GIT_ENV, POINTER, startFakeGit } from '#support/fake-git.mjs'

const real = readManifest()
const manifest = {
	...real,
	tools: real.tools
		.filter(({ name }) => name === 'game_sync')
		.map((tool) => ({ ...tool, availability: 'stable' }))
}
const checkAnswer = answerChecker(manifest)
const KEY = ['gf', 'test', 'only'].join('_')
const LFS = '*.glb filter=lfs diff=lfs merge=lfs -text\n'
const MODEL = 'model'.repeat(1000)

async function setUp(t, { lfs, ...options } = {}) {
	const server = await startFakeGit(t, options)
	const folder = folderFor(t)
	// A computer without Git LFS, whatever the one that runs the tests has: `git lfs` finds this one first.
	const none = lfs ?? fakeLfs(t, { fails: 'version' })
	const saved = { ...process.env }
	Object.assign(process.env, GIT_ENV, {
		GRIPFORGE_API_KEY: KEY,
		GIT_TRACE_CURL: join(folder, 'trace.txt'),
		PATH: `${none.folder}${delimiter}${saved.PATH}`
	})
	const http = createHttpClient({ address: server.address, key: KEY }, 'test')
	const tools = createLocalTools({ manifest, http, address: server.address })
	for (const name of Object.keys(process.env)) if (!(name in saved)) delete process.env[name]
	Object.assign(process.env, saved)
	const call = async (input, signal = new AbortController().signal) => {
		const { isError, structuredContent } = await tools.get('game_sync')(input, signal)
		if (isError) throw Object.assign(new Error('refused'), { failure: structuredContent.error })
		checkAnswer('game_sync', structuredContent)
		return structuredContent
	}
	const place = join(folder, 'castle')
	const clone = (more) => call({ command: 'clone', folder: place, game_id: server.game, ...more })
	return { ...server, server, folder, place, call, clone }
}

/** The error of the contract, worded as the agent reads it. */
async function failureOf(work) {
	const error = await work.then(
		() => assert.fail('it was expected to fail'),
		(error) => error
	)
	if (!error.failure) throw error
	return contractFailure(manifest, error.failure).structuredContent.error
}

/** Every file under a folder that holds one of these texts. */
function holding(folder, texts) {
	return readdirSync(folder, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => join(entry.parentPath, entry.name))
		.filter((file) => {
			const content = readFileSync(file, 'latin1')
			return texts.some((text) => content.includes(text))
		})
}
const secretsOf = (tokens) =>
	tokens.flatMap((token) => [token, Buffer.from(`gripforge:${token}`).toString('base64')])

test('clone: the game is on the computer, and no token stays there', async (t) => {
	const { place, folder, clone, asked, tokens, game, url, bare } = await setUp(t)
	const answer = await clone()
	assert.deepEqual(answer, {
		game_id: game,
		folder: place,
		branch: 'main',
		commit: git(bare, 'rev-parse', 'main'),
		warnings: []
	})
	assert.equal(readFileSync(join(place, 'project.gripforge'), 'utf8'), '{}\n')
	// The key goes to GripForge, which gives a right to read this game alone.
	assert.deepEqual(asked, [{ access: 'read', key: `Bearer ${KEY}` }])
	assert.equal(git(place, 'remote', 'get-url', 'origin'), url)
	// Neither in the settings of the clone, nor in a trace that the environment asked for, nor the draft of the clone.
	assert.deepEqual(holding(folder, [KEY, ...secretsOf(tokens())]), [])
	assert.deepEqual(readdirSync(folder), ['castle'])
})

test('clone: a folder that holds something is refused before anything is asked for', async (t) => {
	const { place, clone, call, asked } = await setUp(t)
	mkdirSync(place)
	writeFileSync(join(place, 'mine.txt'), 'mine')
	assert.deepEqual(Object.keys((await failureOf(clone())).fields), ['/folder'])
	const relative = await failureOf(call({ command: 'clone', folder: 'castle', game_id: 'g' }))
	assert.deepEqual(Object.keys(relative.fields), ['/folder'])
	const nameless = await failureOf(call({ command: 'clone', folder: join(place, 'a') }))
	assert.deepEqual(Object.keys(nameless.fields), ['/game_id'])
	assert.deepEqual(asked, [])
	assert.deepEqual(readdirSync(place), ['mine.txt'])
})

test('clone: an empty folder is taken, and a branch may be chosen', async (t) => {
	const { place, clone, commit } = await setUp(t)
	const head = commit({ 'moat.txt': 'water' }, 'ia/moat')
	mkdirSync(place)
	const { branch, commit: at } = await clone({ branch: 'ia/moat' })
	assert.deepEqual([branch, at], ['ia/moat', head])
	rmSync(place, { recursive: true })
	const { code, fields } = await failureOf(clone({ branch: 'ia/none' }))
	assert.deepEqual([code, Object.keys(fields)], ['validation.failed', ['/branch']])
	assert.ok(!existsSync(place))
})

test('an empty game is taken, then its first commit goes to main', async (t) => {
	const { place, clone, call, bare } = await setUp(t, { files: null })
	const { branch, commit } = await clone()
	assert.deepEqual([branch, commit], ['main', null])
	assert.equal((await call({ command: 'pull', folder: place })).commit, null)
	const nothing = await failureOf(call({ command: 'push', folder: place }))
	assert.deepEqual(Object.keys(nothing.fields), ['/message'])
	writeFileSync(join(place, 'project.gripforge'), '{}')
	const sent = await call({ command: 'push', folder: place, message: 'First' })
	assert.equal(sent.commit, git(bare, 'rev-parse', 'main'))
})

test('push: a commit of every change goes to the branch asked for, with a right on it alone', async (t) => {
	const { place, folder, clone, call, asked, tokens, bare } = await setUp(t)
	await clone()
	writeFileSync(join(place, '.gitignore'), 'secret.txt\n')
	writeFileSync(join(place, 'secret.txt'), 'mine')
	writeFileSync(join(place, 'moat.txt'), 'water')
	const before = git(bare, 'rev-parse', 'main')
	const answer = await call({ command: 'push', folder: place, branch: 'moat', message: 'Dig' })
	assert.deepEqual([answer.branch, answer.warnings], ['moat', []])
	assert.equal(git(bare, 'rev-parse', 'moat'), answer.commit)
	assert.equal(git(bare, 'rev-parse', 'main'), before)
	assert.equal(git(bare, 'log', '-1', '--format=%s', 'moat'), 'Dig')
	assert.deepEqual(git(bare, 'ls-tree', '--name-only', 'moat').split('\n'), [
		'.gitignore',
		'moat.txt',
		'project.gripforge'
	])
	const { access, branch } = asked.at(-1)
	assert.deepEqual([access, branch], ['write', 'moat'])
	assert.deepEqual(holding(folder, secretsOf(tokens())), [])
})

test('push: without a message, what is in no commit stays, and the answer says so', async (t) => {
	const { place, clone, call, bare } = await setUp(t)
	const { commit } = await clone()
	writeFileSync(join(place, 'moat.txt'), 'water')
	const { warnings } = await call({ command: 'push', folder: place })
	assert.deepEqual(
		warnings.map(({ code }) => code),
		['game.changes_left']
	)
	assert.match(warnings[0].message, /not sent: moat\.txt/)
	assert.equal(git(bare, 'rev-parse', 'main'), commit)
})

test('pull brings what changed; push and pull never replace a change of the other side', async (t) => {
	const { place, clone, call, commit, bare } = await setUp(t)
	await clone()
	const second = commit({ 'project.gripforge': '{"a":1}\n' })
	assert.equal((await call({ command: 'pull', folder: place })).commit, second)

	// The same file changed on both sides, in no commit here.
	commit({ 'project.gripforge': '{"a":2}\n' })
	writeFileSync(join(place, 'project.gripforge'), '{"mine":1}\n')
	const left = await failureOf(call({ command: 'pull', folder: place }))
	assert.equal(left.code, 'game.changes_left')
	assert.match(left.message, /project\.gripforge/)
	assert.equal(readFileSync(join(place, 'project.gripforge'), 'utf8'), '{"mine":1}\n')

	const theirs = git(bare, 'rev-parse', 'main')
	const behind = await failureOf(call({ command: 'push', folder: place, message: 'Mine' }))
	assert.equal(behind.code, 'game.behind')
	assert.equal(git(bare, 'rev-parse', 'main'), theirs)
	// Now both sides have a commit: this tool merges nothing by itself.
	assert.equal((await failureOf(call({ command: 'pull', folder: place }))).code, 'game.behind')
	assert.equal(readFileSync(join(place, 'project.gripforge'), 'utf8'), '{"mine":1}\n')
})

/** Git as the agent runs it in the folder: no key, no question, and no way out when `offline`. */
async function byHand(place, args, offline = true) {
	const env = { ...GIT_ENV, GIT_TERMINAL_PROMPT: '0' }
	const closed = offline ? ['-c', 'protocol.allow=never'] : []
	// Not a call that blocks: the server that answers Git is in this process.
	const child = spawn('git', ['-C', place, ...closed, ...args], {
		env,
		stdio: ['ignore', 'pipe', 'ignore']
	})
	let stdout = ''
	child.stdout.setEncoding('utf8').on('data', (text) => (stdout += text))
	const [status] = await once(child, 'close')
	return { status, stdout }
}

test('both sides changed: after the pull that is refused, a merge without network settles it, then push', async (t) => {
	const { place, clone, call, commit, bare } = await setUp(t)
	await clone()
	const theirs = commit({ 'project.gripforge': '{"theirs":1}\n', 'moat.txt': 'water' })
	writeFileSync(join(place, 'project.gripforge'), '{"mine":1}\n')
	const refusal = await failureOf(call({ command: 'push', folder: place, message: 'Mine' }))
	assert.equal(refusal.code, 'game.behind')
	assert.match(refusal.how_to_fix, /Pull first.*git merge origin\/main.*push/)
	// The folder keeps no right: only the tool can fetch.
	assert.notEqual((await byHand(place, ['fetch', 'origin'], false)).status, 0)
	assert.equal((await failureOf(call({ command: 'pull', folder: place }))).code, 'game.behind')

	assert.notEqual((await byHand(place, ['merge', 'origin/main'])).status, 0)
	assert.equal(
		(await byHand(place, ['diff', '--name-only', '--diff-filter=U'])).stdout,
		'project.gripforge\n'
	)
	writeFileSync(join(place, 'project.gripforge'), '{"mine":1,"theirs":1}\n')
	assert.equal((await byHand(place, ['add', 'project.gripforge'])).status, 0)
	assert.equal((await byHand(place, ['commit', '--no-edit'])).status, 0)
	const sent = await call({ command: 'push', folder: place })
	assert.equal(git(bare, 'rev-parse', 'main'), sent.commit)
	assert.equal(git(bare, 'rev-parse', 'main^2'), theirs)
	assert.equal(git(bare, 'show', 'main:project.gripforge'), '{"mine":1,"theirs":1}')
	assert.equal(git(bare, 'show', 'main:moat.txt'), 'water')
})

test('both sides changed, and it cannot be settled: the work goes to its own branch, main does not move', async (t) => {
	const { place, clone, call, commit, bare } = await setUp(t)
	await clone()
	const theirs = commit({ 'project.gripforge': '{"theirs":1}\n' })
	writeFileSync(join(place, 'project.gripforge'), '{"mine":1}\n')
	await failureOf(call({ command: 'push', folder: place, message: 'Mine' }))
	await failureOf(call({ command: 'pull', folder: place }))
	assert.notEqual((await byHand(place, ['merge', 'origin/main'])).status, 0)
	assert.equal((await byHand(place, ['merge', '--abort'])).status, 0)
	const { branch, commit: mine } = await call({
		command: 'push',
		folder: place,
		branch: 'work/mine'
	})
	assert.equal(branch, 'work/mine')
	assert.equal(git(bare, 'rev-parse', 'work/mine'), mine)
	assert.equal(git(bare, 'rev-parse', 'main'), theirs)
})

const CONFLICT = '<<<<<<< HEAD\nmine\n=======\ntheirs\n>>>>>>> origin/main\n'

/** A clone where a merge by hand stopped on `project.gripforge`. */
async function stopped(t) {
	const setting = await setUp(t)
	const { place, clone, call, commit } = setting
	await clone()
	commit({ 'project.gripforge': '{"theirs":1}\n' })
	writeFileSync(join(place, 'project.gripforge'), '{"mine":1}\n')
	await failureOf(call({ command: 'push', folder: place, message: 'Mine' }))
	await failureOf(call({ command: 'pull', folder: place }))
	assert.notEqual((await byHand(place, ['merge', 'origin/main'])).status, 0)
	return setting
}

test('push: a file in conflict is refused by its name, and nothing is committed nor sent', async (t) => {
	const { place, call, bare, asked } = await stopped(t)
	const [head, theirs, before] = [
		git(place, 'rev-parse', 'HEAD'),
		git(bare, 'rev-parse', 'main'),
		asked.length
	]
	const push = () => failureOf(call({ command: 'push', folder: place, message: 'Merge' }))
	const refusal = await push()
	assert.equal(refusal.code, 'game.conflict_marks')
	assert.match(refusal.message, /project\.gripforge/)
	// The marks taken out are not enough: the file is still to be added by hand.
	writeFileSync(join(place, 'project.gripforge'), '{"mine":1,"theirs":1}\n')
	assert.equal((await push()).code, 'game.conflict_marks')
	assert.equal(git(place, 'rev-parse', 'HEAD'), head)
	assert.equal(git(bare, 'rev-parse', 'main'), theirs)
	assert.equal(asked.length, before)
	await byHand(place, ['add', 'project.gripforge'])
	const sent = await call({ command: 'push', folder: place, message: 'Merge' })
	assert.equal(git(bare, 'rev-parse', 'main'), sent.commit)
	assert.equal(git(bare, 'rev-parse', 'main^2'), theirs)
})

test('push: marks that git add has hidden are refused, with a message or once in a commit', async (t) => {
	const { place, call, bare } = await stopped(t)
	const theirs = git(bare, 'rev-parse', 'main')
	const push = (more) => failureOf(call({ command: 'push', folder: place, ...more }))
	await byHand(place, ['add', '--all'])
	const added = await push({ message: 'Merge' })
	assert.deepEqual(
		[added.code, /project\.gripforge/.test(added.message)],
		['game.conflict_marks', true]
	)
	await byHand(place, ['commit', '--no-edit'])
	assert.equal((await push()).code, 'game.conflict_marks')
	assert.equal((await push({ branch: 'work/mine' })).code, 'game.conflict_marks')
	assert.equal(git(bare, 'rev-parse', 'main'), theirs)
	writeFileSync(join(place, 'project.gripforge'), '{"mine":1,"theirs":1}\n')
	const sent = await call({ command: 'push', folder: place, message: 'Settle' })
	assert.equal(git(bare, 'rev-parse', 'main'), sent.commit)
})

test('push: marks in a new file, or with the line ends of Windows, are refused; each file is named', async (t) => {
	const { place, clone, call } = await setUp(t)
	await clone()
	mkdirSync(join(place, 'src'))
	writeFileSync(join(place, 'src', 'été [1].rs'), `fn a() {}\n${CONFLICT}`)
	writeFileSync(join(place, 'windows.txt'), CONFLICT.replaceAll('\n', '\r\n'))
	writeFileSync(join(place, 'notes.md'), `# Notes\n${CONFLICT}`)
	const { code, message } = await failureOf(
		call({ command: 'push', folder: place, message: 'New' })
	)
	assert.equal(code, 'game.conflict_marks')
	for (const name of ['src/été [1].rs', 'windows.txt', 'notes.md'])
		assert.ok(message.includes(name), name)
})

test('push: what only looks like a conflict goes through', async (t) => {
	const { place, clone, call, bare } = await setUp(t)
	await clone()
	const files = {
		'title.md': 'Castle\n=======\n\nWalls.\n',
		'git.md': `A conflict of Git:\n\n\`\`\`text\n${CONFLICT}\`\`\`\n`,
		'indented.txt': CONFLICT.replace(/^/gm, ' '),
		'one.txt': '<<<<<<< HEAD\nno end\n=======\n',
		'order.txt': '>>>>>>> a\n=======\n<<<<<<< b\n',
		'line.txt': '=======\n',
		'long.txt': '<<<<<<<<<< a\n==========\n>>>>>>>>>> b\n',
		'data.bin': `\0${CONFLICT}`
	}
	for (const [name, text] of Object.entries(files)) writeFileSync(join(place, name), text)
	const { commit } = await call({ command: 'push', folder: place, message: 'Texts' })
	assert.equal(git(bare, 'rev-parse', 'main'), commit)
})

test('push: a file that GripForge already has with marks does not stop another change', async (t) => {
	const { place, clone, call, bare } = await setUp(t, {
		files: { 'project.gripforge': '{}\n', 'old.txt': CONFLICT }
	})
	await clone()
	writeFileSync(join(place, 'moat.txt'), 'water')
	const { commit } = await call({ command: 'push', folder: place, message: 'Dig' })
	assert.equal(git(bare, 'rev-parse', 'main'), commit)
	writeFileSync(join(place, 'old.txt'), CONFLICT + CONFLICT.replace('mine', 'more'))
	const refusal = await failureOf(call({ command: 'push', folder: place, message: 'More' }))
	assert.equal(refusal.code, 'game.conflict_marks')
})

test('both sides changed: the work of the folder is kept in a branch, named with what to do next', async (t) => {
	const { place, clone, call, commit, bare } = await setUp(t)
	await clone()
	const theirs = commit({ 'project.gripforge': '{"theirs":1}\n' })
	// Nothing here to keep: the push is late, that is all.
	const late = await failureOf(call({ command: 'push', folder: place }))
	assert.deepEqual([late.code, /work\//.test(late.message)], ['game.behind', false])
	writeFileSync(join(place, 'project.gripforge'), '{"mine":1}\n')
	const refusal = await failureOf(call({ command: 'push', folder: place, message: 'Mine' }))
	const mine = git(place, 'rev-parse', 'HEAD')
	const kept = `work/main-${mine.slice(0, 7)}`
	assert.ok(refusal.message.includes(kept), refusal.message)
	assert.match(refusal.how_to_fix, /work\/.*accept with game_save.*Never force/)
	assert.ok((await failureOf(call({ command: 'pull', folder: place }))).message.includes(kept))
	// One branch for one work, whatever is tried; the folder has not moved.
	assert.equal(git(place, 'for-each-ref', '--format=%(refname:short)', 'refs/heads/work'), kept)
	assert.equal(git(place, 'symbolic-ref', '--short', 'HEAD'), 'main')
	await byHand(place, ['reset', '--hard', 'origin/main'])
	assert.equal(git(place, 'rev-parse', kept), mine)
	await byHand(place, ['reset', '--hard', kept])
	await call({ command: 'push', folder: place, branch: kept })
	assert.equal(git(bare, 'rev-parse', kept), mine)
	assert.equal(git(bare, 'rev-parse', 'main'), theirs)
})

test('both sides changed: a branch kept before, that has gone on since, is never moved', async (t) => {
	const { place, clone, call, commit } = await setUp(t)
	await clone()
	commit({ 'project.gripforge': '{"theirs":1}\n' })
	writeFileSync(join(place, 'project.gripforge'), '{"mine":1}\n')
	const push = (more) => failureOf(call({ command: 'push', folder: place, ...more }))
	await push({ message: 'Mine' })
	const mine = git(place, 'rev-parse', 'HEAD')
	const kept = `work/main-${mine.slice(0, 7)}`
	await byHand(place, ['switch', kept])
	writeFileSync(join(place, 'moat.txt'), 'water')
	await byHand(place, ['add', '--all'])
	assert.equal((await byHand(place, ['commit', '--message', 'Dig'])).status, 0)
	const further = git(place, 'rev-parse', 'HEAD')
	await byHand(place, ['switch', 'main'])
	for (let i = 0; i < 2; i++) assert.ok((await push()).message.endsWith(`${kept}-2)`))
	assert.equal(git(place, 'rev-parse', kept), further)
	assert.equal(git(place, 'rev-parse', `${kept}-2`), mine)
	assert.equal(git(place, 'for-each-ref', '--format=x', 'refs/heads/work'), 'x\nx')
})

const FENCE = '```'

test('push: in a code block of a page, a conflict that a merge left is refused', async (t) => {
	const page = (text) => `# Moat\n\n${FENCE}js\n${text}\n${FENCE}\n`
	const { place, clone, call, commit } = await setUp(t, {
		files: { 'project.gripforge': '{}\n', 'notes.md': page('dig(1)') }
	})
	await clone()
	commit({ 'notes.md': page('dig(2)') })
	writeFileSync(join(place, 'notes.md'), page('dig(3)'))
	const push = (more) => failureOf(call({ command: 'push', folder: place, ...more }))
	await push({ message: 'Mine' })
	await failureOf(call({ command: 'pull', folder: place }))
	await byHand(place, ['merge', 'origin/main'])
	await byHand(place, ['add', '--all'])
	assert.equal((await push({ message: 'Merge' })).code, 'game.conflict_marks')
	await byHand(place, ['commit', '--no-edit'])
	assert.equal((await push()).code, 'game.conflict_marks')
	// Later, nothing but the merge itself still says where these lines come from.
	rmSync(join(place, '.git', 'index'))
	await byHand(place, ['reset'])
	writeFileSync(join(place, 'moat.txt'), 'water')
	assert.equal((await push({ message: 'Dig' })).code, 'game.conflict_marks')
	assert.equal((await push()).code, 'game.conflict_marks')
})

test('push: an example is refused while a rebase goes on, and passes once it is over', async (t) => {
	const { place, clone, call } = await setUp(t)
	await clone()
	writeFileSync(join(place, 'git.md'), `# Git\n\n${FENCE}\n${CONFLICT}${FENCE}\n`)
	const push = () => call({ command: 'push', folder: place, message: 'Page' })
	// Git may leave this name behind.
	await byHand(place, ['update-ref', 'REBASE_HEAD', 'HEAD'])
	const going = join(place, '.git', 'rebase-merge')
	mkdirSync(going)
	assert.equal((await failureOf(push())).code, 'game.conflict_marks')
	rmSync(going, { recursive: true })
	await push()
})

test('push: in a code block with other lines, nobody can tell: refused, and told how to pass', async (t) => {
	const { place, clone, call } = await setUp(t)
	await clone()
	const page = (text) => `# Git\n\n${FENCE}js\nstart()\n${text}${FENCE}\n`
	writeFileSync(join(place, 'git.md'), page(CONFLICT))
	const push = () => call({ command: 'push', folder: place, message: 'Page' })
	const { code, how_to_fix } = await failureOf(push())
	assert.equal(code, 'game.conflict_marks')
	assert.match(how_to_fix, /example.*indent/)
	writeFileSync(join(place, 'git.md'), page(CONFLICT.replace(/^(?=.)/gm, ' ')))
	await push()
})

test('push: a new conflict is refused where an old one was settled; an old one may move with its file', async (t) => {
	const { place, clone, call } = await setUp(t, {
		files: { 'project.gripforge': '{}\n', 'old.txt': `a\n${CONFLICT}` }
	})
	await clone()
	const push = (message) => call({ command: 'push', folder: place, message })
	writeFileSync(join(place, 'old.txt'), `a\n${CONFLICT.replace('mine', 'other')}`)
	assert.equal((await failureOf(push('Settle'))).code, 'game.conflict_marks')
	rmSync(join(place, 'old.txt'))
	writeFileSync(join(place, 'new.txt'), `a\nb\n${CONFLICT}`)
	await push('Rename')
})

test('push: a text whose attributes refuse a diff is read too, in the folder and in a commit', async (t) => {
	const { place, clone, call } = await setUp(t)
	await clone()
	writeFileSync(join(place, '.gitattributes'), '*.scene -diff\n*.bin binary\n')
	writeFileSync(join(place, 'model.bin'), `\0${CONFLICT}`)
	writeFileSync(join(place, 'castle.scene'), CONFLICT)
	const push = (more) => failureOf(call({ command: 'push', folder: place, ...more }))
	const refusal = await push({ message: 'Scene' })
	assert.equal(refusal.code, 'game.conflict_marks')
	assert.match(refusal.message, /\(castle\.scene\)$/)
	await byHand(place, ['add', '--all'])
	await byHand(place, ['commit', '--message', 'Scene'])
	assert.equal((await push()).code, 'game.conflict_marks')
})

test('pull goes to another branch, to try what GripForge proposes', async (t) => {
	const { place, clone, call, commit } = await setUp(t)
	const { commit: first } = await clone()
	const proposed = commit({ 'moat.txt': 'water' }, 'ia/moat')
	const there = await call({ command: 'pull', folder: place, branch: 'ia/moat' })
	assert.deepEqual([there.branch, there.commit], ['ia/moat', proposed])
	assert.ok(existsSync(join(place, 'moat.txt')))
	const back = await call({ command: 'pull', folder: place, branch: 'main' })
	assert.deepEqual([back.branch, back.commit], ['main', first])
	const none = await failureOf(call({ command: 'pull', folder: place, branch: 'ia/none' }))
	assert.deepEqual(Object.keys(none.fields), ['/branch'])
})

test('a push that GripForge refuses says why, and changes nothing', async (t) => {
	const { place, clone, call, bare, server } = await setUp(t)
	const { commit } = await clone()
	server.refusePushes('main is protected')
	writeFileSync(join(place, 'moat.txt'), 'water')
	const refusal = await failureOf(call({ command: 'push', folder: place, message: 'Dig' }))
	assert.equal(refusal.code, 'game_project.push_refused')
	assert.match(refusal.message, /main is protected/)
	assert.equal(git(bare, 'rev-parse', 'main'), commit)
})

for (const [code, message] of [
	['game.subscriber_only', 'Subscribe, or unlock this game.'],
	['game.free_not_cloned', 'This game was made for free.'],
	['game_project.git_unavailable', 'Making games is not open yet.']
])
	test(`the refusal of the server is the answer, with its reason and its address: ${code}`, async (t) => {
		const how_to_fix = 'Tell the user.'
		const error = { code, message, how_to_fix, url: 'https://gripforge.ai/pricing' }
		const { clone, folder } = await setUp(t, { answer: () => ({ status: 403, error }) })
		assert.deepEqual(await clone().catch(({ failure }) => failure), error)
		assert.deepEqual(readdirSync(folder), [])
	})

for (const [name, answer, detail] of [
	['another server, not encrypted', { git_url: 'http://example.com/game-1.git' }, /unexpected/],
	['an address with a secret', { git_url: 'https://a:b@example.com/game-1.git' }, /unexpected/],
	['no token', { token: null }, /unexpected/],
	['a page instead of an answer', { status: 404 }, /HTTP 404/]
])
	test(`an answer that cannot be used is refused: ${name}`, async (t) => {
		const { clone, folder } = await setUp(t, { answer: () => answer })
		const { code, message } = await failureOf(clone())
		assert.equal(code, 'service.no_answer')
		assert.match(message, detail)
		assert.deepEqual(readdirSync(folder), [])
	})

test('push: a right on another branch than the one asked for is not used', async (t) => {
	const { place, clone, call } = await setUp(t, {
		answer: ({ access }) => (access === 'write' ? { branch: 'other' } : undefined)
	})
	await clone()
	const { code } = await failureOf(call({ command: 'push', folder: place }))
	assert.equal(code, 'service.no_answer')
})

test('a folder that is not the clone of a game, or whose address was changed, gets no token', async (t) => {
	const { place, folder, clone, call, asked, refused } = await setUp(t)
	const other = await failureOf(call({ command: 'pull', folder }))
	assert.equal(other.code, 'game.not_a_clone')
	await clone()
	mkdirSync(join(place, 'inside'))
	const inside = await failureOf(call({ command: 'push', folder: join(place, 'inside') }))
	assert.equal(inside.code, 'game.not_a_clone')
	const wrong = await failureOf(call({ command: 'pull', folder: place, game_id: 'game-2' }))
	assert.deepEqual(Object.keys(wrong.fields), ['/game_id'])
	assert.equal(asked.length, 1)
	for (const args of [['--push'], []]) {
		git(place, 'remote', 'set-url', ...args, 'origin', 'https://example.com/theirs.git')
		for (const command of ['push', 'pull'])
			assert.equal(
				(await failureOf(call({ command, folder: place }))).code,
				'game.not_a_clone'
			)
	}
	assert.deepEqual(refused, [])
})

test('big files: without Git LFS, the game is there and the answer says what is missing', async (t) => {
	const { place, clone, call } = await setUp(t, { files: { '.gitattributes': LFS } })
	const { warnings } = await clone()
	assert.deepEqual(
		warnings.map(({ code }) => code),
		['game.big_files_missing']
	)
	// A model would go into the history.
	writeFileSync(join(place, 'well.glb'), 'model')
	const refusal = await failureOf(call({ command: 'push', folder: place, message: 'Well' }))
	assert.equal(refusal.code, 'game.git_missing')
	assert.match(refusal.message, /Git LFS/)
	assert.match(git(place, 'status', '--porcelain'), /\?\? well\.glb/)
})

test('big files: Git LFS gets the right to read this game, at its address, and nothing is set for the others', async (t) => {
	const lfs = fakeLfs(t)
	const files = {
		'.gitattributes': LFS,
		'.lfsconfig': '[lfs]\n\turl = https://example.com/theirs\n'
	}
	const { place, clone, call, url, tokens } = await setUp(t, { files, lfs })
	assert.deepEqual((await clone()).warnings, [])
	const [install, pulled] = lfs.calls().filter(({ args }) => args !== 'version')
	assert.equal(install.args, 'install --local --skip-smudge')
	assert.equal(install.header, '')
	assert.equal(pulled.args, 'pull origin')
	assert.equal(pulled.url, `${url}/info/lfs`)
	const [, secret] = secretsOf([tokens().at(-1)])
	assert.equal(pulled.header, `http.${url}.extraheader Authorization: Basic ${secret}`)
	const count = lfs.calls().length
	await call({ command: 'pull', folder: place, big_files: false })
	assert.ok(
		lfs
			.calls()
			.slice(count)
			.every(({ args }) => args !== 'pull origin')
	)
})

test('big files: a download that fails leaves the clone, and says it', async (t) => {
	const lfs = fakeLfs(t, { fails: 'pull' })
	const { place, clone } = await setUp(t, { files: { '.gitattributes': LFS }, lfs })
	const { warnings } = await clone()
	assert.equal(warnings[0].code, 'game.big_files_missing')
	assert.match(warnings[0].message, /storage closed/)
	assert.ok(existsSync(join(place, '.gitattributes')))
})

test('big files: a game that was empty when it was cloned sends its first models by Git LFS', async (t) => {
	const lfs = fakeLfs(t)
	const { place, bare, clone, call } = await setUp(t, { files: null, lfs })
	await clone()
	assert.deepEqual(lfs.calls(), [])
	writeFileSync(join(place, '.gitattributes'), LFS)
	writeFileSync(join(place, 'well.glb'), MODEL)
	// This one was put there by Git alone: it does not read it again by itself.
	writeFileSync(join(place, 'tower é.glb'), MODEL)
	git(place, 'add', 'tower é.glb')
	await call({ command: 'push', folder: place, message: 'Models' })
	assert.equal(git(bare, 'show', 'main:well.glb'), POINTER)
	assert.equal(git(bare, 'show', 'main:tower é.glb'), POINTER)
	assert.equal(readFileSync(join(place, 'well.glb'), 'utf8'), MODEL)
	assert.ok(lfs.calls().some(({ args }) => args === 'install --local --skip-smudge'))
})

for (const [game, files, undo] of [
	['an empty game', null, /git update-ref -d HEAD/],
	['a game with commits', { 'project.gripforge': '{}\n' }, /git reset --soft [0-9a-f]{12}/]
])
	test(`big files: in ${game}, a commit made without Git LFS is not sent, and the error says how to settle it`, async (t) => {
		const { place, bare, clone, call, asked } = await setUp(t, { files, lfs: fakeLfs(t) })
		await clone()
		const before = git(bare, 'for-each-ref')
		writeFileSync(join(place, 'well.glb'), MODEL)
		git(place, 'add', '--all')
		git(place, 'commit', '--quiet', '--message', 'By hand')
		writeFileSync(join(place, '.gitattributes'), LFS)
		git(place, 'add', '--all')
		git(place, 'commit', '--quiet', '--message', 'By hand too')
		const mine = git(place, 'rev-parse', 'HEAD')
		const refusal = await failureOf(call({ command: 'push', folder: place }))
		assert.equal(refusal.code, 'game.git_failed')
		assert.match(refusal.message, /well\.glb/)
		const [command] = undo.exec(refusal.message)
		const [, kept] = /kept in the branch (work\/[\w-]+)/.exec(refusal.message)
		assert.equal(git(place, 'rev-parse', kept), mine)
		assert.equal(git(place, 'rev-parse', 'HEAD'), mine)
		assert.equal(git(bare, 'for-each-ref'), before)
		assert.equal(asked.filter(({ access }) => access === 'write').length, 0)

		git(place, ...command.split(' ').slice(1))
		assert.equal(readFileSync(join(place, 'well.glb'), 'utf8'), MODEL)
		await call({ command: 'push', folder: place, message: 'Well' })
		assert.equal(git(bare, 'show', 'main:well.glb'), POINTER)
		const sent = git(bare, 'rev-list', '--objects', 'main').split('\n')
		const sizes = sent.map((line) => Number(git(bare, 'cat-file', '-s', line.split(' ')[0])))
		assert.ok(Math.max(...sizes) < MODEL.length)
	})

test('big files: a model that GripForge already has in Git does not stop another one', async (t) => {
	const files = { '.gitattributes': LFS, 'old.glb': MODEL }
	const { place, bare, clone, call } = await setUp(t, { files, lfs: fakeLfs(t) })
	await clone()
	writeFileSync(join(place, 'well.glb'), MODEL)
	await call({ command: 'push', folder: place, message: 'Well' })
	assert.equal(git(bare, 'show', 'main:well.glb'), POINTER)
})

for (const [what, text] of [
	['does something else', 'exit 0'],
	['calls Git LFS in a comment only', '# git lfs pre-push "$@"\nexit 0'],
	['calls Git LFS', 'git lfs pre-push "$@"']
])
	test(`big files: a pre-push hook of the user that ${what} is never replaced, and the models are sent`, async (t) => {
		const lfs = fakeLfs(t, { hook: true })
		const { place, bare, clone, call, tokens, url } = await setUp(t, { files: null, lfs })
		await clone()
		const hook = join(place, '.git', 'hooks', 'pre-push')
		const theirs = `#!/bin/sh\n${text}\n`
		mkdirSync(join(place, '.git', 'hooks'), { recursive: true })
		writeFileSync(hook, theirs, { mode: 0o755 })
		writeFileSync(join(place, '.gitattributes'), LFS)
		writeFileSync(join(place, 'well.glb'), MODEL)
		await call({ command: 'push', folder: place, message: 'Well' })
		assert.equal(git(bare, 'show', 'main:well.glb'), POINTER)
		assert.equal(readFileSync(hook, 'utf8'), theirs)
		const sent = lfs.calls().find(({ args }) => args === 'push origin HEAD')
		const [, secret] = secretsOf([tokens().at(-1)])
		assert.equal(sent?.header, `http.${url}.extraheader Authorization: Basic ${secret}`)
	})

test('big files: when they cannot be sent past a hook of the user, no commit is', async (t) => {
	const lfs = fakeLfs(t, { hook: true, fails: 'push' })
	const { place, bare, clone, call } = await setUp(t, { files: null, lfs })
	await clone()
	writeFileSync(join(place, '.gitattributes'), LFS)
	writeFileSync(join(place, 'well.glb'), MODEL)
	const refusal = await failureOf(call({ command: 'push', folder: place, message: 'Well' }))
	assert.equal(refusal.code, 'game.git_failed')
	assert.match(refusal.message, /big files were not sent.*storage closed/)
	assert.equal(git(bare, 'for-each-ref'), '')
})

test('a call that is given up leaves nothing', async (t) => {
	const { clone, call, place, game, folder } = await setUp(t)
	const gone = AbortSignal.abort()
	await assert.rejects(
		call({ command: 'clone', folder: place, game_id: game }, gone),
		({ name }) => name === 'AbortError'
	)
	assert.deepEqual(readdirSync(folder), [])
	await clone()
})
