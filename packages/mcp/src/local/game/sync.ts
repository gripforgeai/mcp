// game_sync: takes a game of GripForge on this computer with Git, and sends the changes back. It never forces anything:
// when both sides changed, the user decides.
import { lstat, readdir, readFile, rename, rmdir } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, normalize } from 'node:path'
import { openFolder, withDrafts } from '../target.js'
import {
	LocalFailure,
	systemCode,
	wrongArgument,
	type LocalContext,
	type LocalTool
} from '../tool.js'
import { createAskAccess } from './access.js'
import { createConflicts } from './conflicts.js'
import { createGit, gitFailed, lastWords, missing, type Git } from './git.js'

/** Setting of the clone that says which game it is. */
const GAME = 'gripforge.game'

type Warnings = ReturnType<LocalContext['warningOf']>[]

export function createGameSync({
	http,
	address,
	warningOf,
	git = createGit(process.env)
}: Pick<LocalContext, 'http' | 'address' | 'warningOf'> & { git?: Git }): LocalTool<'game_sync'> {
	const ask = createAskAccess({ http, address })
	const conflictsOf = createConflicts(git)

	return async (
		{ command, folder, game_id: game, branch, message, big_files = true },
		signal
	) => {
		if (!isAbsolute(folder)) throw wrongArgument('folder', 'must be an absolute path')
		if (command === 'clone') {
			if (!game) throw wrongArgument('game_id', 'needed by clone: see game_list')
			return clone(normalize(folder), game, branch, big_files, signal)
		}
		const place = await openClone(await openFolder(folder), signal)
		if (game && game !== place.game)
			throw wrongArgument('game_id', `this folder is the clone of ${place.game}`)
		return command === 'pull'
			? pull(place, branch, big_files, signal)
			: push(place, branch, message, signal)
	}

	async function clone(
		folder: string,
		game: string,
		branch: string | undefined,
		bigFiles: boolean,
		signal: AbortSignal
	) {
		const parent = await openFolder(dirname(folder))
		const place = join(parent, basename(folder))
		await assertEmpty(place)
		await git.assertReady(parent, signal)
		const access = await ask(game, { access: 'read' }, signal)
		// Beside its place: a clone only shows once it is complete.
		await withDrafts(parent, async (drafts) => {
			const args = ['clone', '--quiet', '--origin', 'origin', '--no-recurse-submodules']
			if (branch) args.push('--branch', branch)
			const { ok, said } = await git.run(drafts, [...args, '--', access.url, 'game'], {
				signal,
				access
			})
			if (!ok) {
				if (branch && /remote branch .* not found/i.test(said)) throw unknownBranch(branch)
				throw gitFailed(lastWords(said))
			}
			const draft = join(drafts, 'game')
			await git.must(draft, ['config', '--local', GAME, game], { signal })
			// An empty game: its first commit goes to main, whatever this computer calls a first branch.
			if (!branch && !(await headOf(draft, signal)))
				await git.must(draft, ['symbolic-ref', 'HEAD', 'refs/heads/main'], { signal })
			await rmdir(place).catch(() => {})
			await rename(draft, place).catch((error: unknown) => {
				throw new LocalFailure({ code: 'file.write_failed', detail: systemCode(error) })
			})
		})
		return result(
			{ folder: place, game },
			await takeBigFiles(place, game, bigFiles, signal),
			signal
		)
	}

	async function pull(
		place: Clone,
		branch: string | undefined,
		bigFiles: boolean,
		signal: AbortSignal
	) {
		const { folder, game } = place
		const access = await ask(game, { access: 'read' }, signal)
		await assertSameAddress(folder, access.url, signal)
		await git.must(folder, ['fetch', '--quiet', '--prune', 'origin'], { signal, access })
		const local = (args: string[]) => git.run(folder, args, { signal })
		const isKnown = async (ref: string) =>
			(await local(['rev-parse', '--verify', '-q', ref])).ok

		const current = await currentBranch(folder, signal)
		const wanted = branch ?? current
		const theirs = `refs/remotes/origin/${wanted}`
		if (!(await isKnown(theirs))) {
			// An empty game, or a branch that only this folder has: there is nothing to bring.
			if (branch && !(await isKnown(`refs/heads/${branch}`))) throw unknownBranch(branch)
			if (branch && branch !== current) await move(['switch', '--quiet', branch])
			return result(place, [], signal)
		}
		if (wanted !== current)
			await move(
				(await isKnown(`refs/heads/${wanted}`))
					? ['switch', '--quiet', wanted]
					: ['switch', '--quiet', '--create', wanted, '--track', `origin/${wanted}`]
			)
		if (await isKnown('HEAD')) {
			const counts = await git.must(
				folder,
				['rev-list', '--left-right', '--count', `HEAD...${theirs}`],
				{ signal }
			)
			const [ours = 0, new_ = 0] = counts.split(/\s+/).map(Number)
			if (ours > 0 && new_ > 0)
				throw behind(
					`${wanted}: ${ours} commits here, ${new_} on GripForge`,
					await keepWork(folder, wanted, signal)
				)
		}
		await move(['merge', '--quiet', '--ff-only', theirs])
		return result(place, await takeBigFiles(folder, game, bigFiles, signal), signal)

		/** Refused by Git when it would replace a change that is in no commit. */
		async function move(args: string[]) {
			const { ok, said } = await local(args)
			if (ok) return
			const files = await changesOf(folder, signal)
			throw files.length > 0 ? changesLeft(files) : gitFailed(lastWords(said))
		}
	}

	async function push(
		place: Clone,
		branch: string | undefined,
		message: string | undefined,
		signal: AbortSignal
	) {
		const { folder, game } = place
		const to = branch ?? (await currentBranch(folder, signal))
		// Without it, the models would go into the history, which GripForge refuses.
		if ((await usesLfs(folder)) && !(await git.hasLfs(folder, signal))) throw missing('Git LFS')
		const changes = await changesOf(folder, signal)
		const known = []
		for (const ref of new Set([to, 'main'].map((name) => `refs/remotes/origin/${name}`)))
			if ((await git.run(folder, ['rev-parse', '--verify', '-q', ref], { signal })).ok)
				known.push(ref)
		const commits = changes.length > 0 && message
		if (commits || (await headOf(folder, signal))) {
			const from = commits ? 'folder' : 'HEAD'
			const conflicts = await conflictsOf(folder, { from, known }, signal)
			if (conflicts.length > 0)
				throw new LocalFailure({ code: 'game.conflict_marks', detail: some(conflicts) })
		}
		const access = await ask(game, { access: 'write', branch: to }, signal)
		await assertSameAddress(folder, access.url, signal)
		const warnings: Warnings = []
		if (commits) {
			await git.must(folder, ['add', '--all'], { signal })
			await git.must(folder, ['commit', '--quiet', '--message', message], { signal })
		} else if (changes.length > 0)
			warnings.push(warningOf('game.changes_left', `not sent: ${some(changes)}`))
		if (!(await headOf(folder, signal)))
			throw wrongArgument('message', 'needed: this folder has no commit to send yet')
		const { ok, out, said } = await git.run(
			folder,
			['push', '--porcelain', 'origin', `HEAD:refs/heads/${to}`],
			{ signal, access }
		)
		if (!ok) {
			// `!<tab>from:to<tab>[rejected] (fetch first)`, or `[remote rejected] (reason)`.
			const refusal = /^!\t[^\t]*\t(.*)$/m.exec(out)?.[1] ?? ''
			if (/^\[rejected\]/.test(refusal)) throw behind(to, await keepWork(folder, to, signal))
			const words = lastWords(said.replace(/^error: failed to push some refs.*$/gm, ''))
			if (/^\[remote rejected\]/.test(refusal))
				throw new LocalFailure({
					code: 'game_project.push_refused',
					detail: /^remote:/m.test(said) ? words : refusal.slice(0, 300)
				})
			throw gitFailed(words)
		}
		return { ...(await result(place, warnings, signal)), branch: to }
	}

	interface Clone {
		folder: string
		game: string
	}

	async function openClone(folder: string, signal: AbortSignal): Promise<Clone> {
		await git.assertReady(folder, signal)
		// The top of a clone only: Git would otherwise take the one of a folder above.
		const top = await lstat(join(folder, '.git')).catch(() => null)
		const { out } = top
			? await git.run(folder, ['config', '--local', '--get', GAME], { signal })
			: { out: '' }
		const game = out.trim()
		if (!/^[\w-]{1,64}$/.test(game)) throw new LocalFailure({ code: 'game.not_a_clone' })
		return { folder, game }
	}

	/** What is written in the folder may have been changed: the token only goes where GripForge says. */
	async function assertSameAddress(folder: string, url: string, signal: AbortSignal) {
		for (const args of [['get-url'], ['get-url', '--push']]) {
			const { out } = await git.run(folder, ['remote', ...args, 'origin'], { signal })
			if (out.trim() !== url)
				throw new LocalFailure({
					code: 'game.not_a_clone',
					detail: 'its remote "origin" has another address'
				})
		}
	}

	/** The folder is already a clone that works: what is missing is told, and the next pull asks for it. */
	async function takeBigFiles(
		folder: string,
		game: string,
		wanted: boolean,
		signal: AbortSignal
	): Promise<Warnings> {
		if (!(await usesLfs(folder))) return []
		const left = (detail: string) => [warningOf('game.big_files_missing', detail)]
		if (!(await git.hasLfs(folder, signal))) return left('Git LFS is not installed')
		// For this clone alone. Without a token, a change of branch must not try to download.
		await git.must(folder, ['lfs', 'install', '--local', '--skip-smudge'], { signal })
		if (!wanted) return []
		// Another token: the first one may have lived long enough for a large game.
		const access = await ask(game, { access: 'read' }, signal)
		const { ok, said } = await git.run(folder, ['lfs', 'pull', 'origin'], { signal, access })
		return ok ? [] : left(lastWords(said))
	}

	async function result({ folder, game }: Clone, warnings: Warnings, signal: AbortSignal) {
		return {
			game_id: game,
			folder,
			branch: await currentBranch(folder, signal),
			commit: await headOf(folder, signal),
			warnings
		}
	}

	async function headOf(folder: string, signal: AbortSignal) {
		const { ok, out } = await git.run(folder, ['rev-parse', '--verify', '-q', 'HEAD'], {
			signal
		})
		return ok ? out.trim() : null
	}

	async function currentBranch(folder: string, signal: AbortSignal) {
		const { ok, out } = await git.run(folder, ['symbolic-ref', '--short', '-q', 'HEAD'], {
			signal
		})
		if (!ok) throw gitFailed('no branch is checked out in this folder')
		return out.trim()
	}

	/** A second name for the commits that GripForge does not have: whatever is tried next, they are found again. */
	async function keepWork(folder: string, to: string, signal: AbortSignal) {
		const head = await headOf(folder, signal)
		const theirs = `refs/remotes/origin/${to}`
		const { ok, out } = await git.run(folder, ['rev-list', '--count', `${theirs}..HEAD`], {
			signal
		})
		if (!head || (ok && out.trim() === '0')) return null
		const first = `work/${to.replaceAll('/', '-')}-${head.slice(0, 7)}`
		// A branch of that name may have gone on since: it is never moved, the next name is taken.
		for (let i = 1; i <= 100; i++) {
			const name = i === 1 ? first : `${first}-${i}`
			const ref = `refs/heads/${name}`
			const there = await git.run(folder, ['rev-parse', '--verify', '-q', ref], { signal })
			if (there.ok && there.out.trim() === head) return name
			if (there.ok) continue
			// The empty value: Git refuses if a branch came there meanwhile.
			const made = await git.run(folder, ['update-ref', ref, head, ''], { signal })
			return made.ok ? name : null
		}
		return null
	}

	/** Paths of the files that are in no commit. */
	async function changesOf(folder: string, signal: AbortSignal) {
		const out = await git.must(folder, ['status', '--porcelain', '-z', '--no-renames'], {
			signal
		})
		return out
			.split('\0')
			.filter(Boolean)
			.map((line) => line.slice(3))
	}
}

const some = (files: string[]) =>
	[...files.slice(0, 5), ...(files.length > 5 ? ['…'] : [])].join(', ')
const behind = (detail: string, kept: string | null) =>
	new LocalFailure({
		code: 'game.behind',
		detail: kept ? `${detail}; kept in the branch ${kept}` : detail
	})
const changesLeft = (files: string[]) =>
	new LocalFailure({ code: 'game.changes_left', detail: some(files) })
const unknownBranch = (name: string) => wrongArgument('branch', `"${name}" is not in this game`)

/** GripForge writes the list of the big files in it when a game is created. */
async function usesLfs(folder: string) {
	const attributes = await readFile(join(folder, '.gitattributes'), 'utf8').catch(() => '')
	return /\bfilter=lfs\b/.test(attributes)
}

async function assertEmpty(place: string) {
	const entry = await lstat(place).catch(() => null)
	if (!entry) return
	if (entry.isDirectory() && (await readdir(place)).length === 0) return
	throw wrongArgument('folder', 'already holds something: give a folder that does not exist yet')
}
