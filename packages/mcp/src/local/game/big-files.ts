// Git LFS in the clone of a game: a model that goes into a commit without it stays in the history for good.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { GitAccess } from './access.js'
import { gitFailed, lastWords, missing, type Git } from './git.js'
import { inParts } from './paths.js'

/** What Git LFS keeps in Git for a file is always smaller. */
const LARGEST_POINTER = 1024
/** A game may hold a lot of files: their names alone are a long text. */
const LONGEST_LIST = 256 * 1024 * 1024

interface Blob {
	id: string
	path: string
}

export function createBigFiles(git: Pick<Git, 'run' | 'must' | 'hasLfs'>) {
	/**
	 * For this clone alone. Without a token, a change of branch must not try to download.
	 * @returns whether the clone keeps a hook of the user: Git LFS never writes over one, so nothing says that `git push` sends the big files
	 */
	async function prepare(folder: string, signal: AbortSignal): Promise<{ ownHook: boolean }> {
		if (!(await git.hasLfs(folder, signal))) throw missing('Git LFS')
		const args = ['lfs', 'install', '--local', '--skip-smudge']
		const { ok, out, said } = await git.run(folder, args, { signal })
		if (ok) return { ownHook: false }
		// The filter comes before the hooks.
		const filter = ['config', '--local', '--get', 'filter.lfs.clean']
		if (
			!/hook already exists/i.test(`${out}\n${said}`) ||
			!(await git.run(folder, filter, { signal })).ok
		)
			throw gitFailed(lastWords(said))
		return { ownHook: true }
	}

	/** Sends the big files of the last commit, without any hook. Nothing else may be sent when it fails. */
	async function send(folder: string, access: GitAccess, signal: AbortSignal) {
		const { ok, said } = await git.run(folder, ['lfs', 'push', 'origin', 'HEAD'], {
			signal,
			access
		})
		if (!ok) throw gitFailed(`the big files were not sent: ${lastWords(said)}`)
	}

	/** After `git add`: a file put there before Git LFS was ready is still whole, and Git sees no reason to read it again. */
	async function stage(folder: string, signal: AbortSignal) {
		// `:<mode> <mode> <id> <id> <letter>`, then the path.
		const args = 'diff --cached --raw --no-abbrev --no-renames --diff-filter=d -z'.split(' ')
		const words = (await git.must(folder, args, { signal, most: LONGEST_LIST })).split('\0')
		const blobs: Blob[] = []
		for (let i = 0; i + 1 < words.length; i += 2)
			blobs.push({ id: words[i]?.split(' ')[3] ?? '', path: words[i + 1] ?? '' })
		for (const paths of inParts(await whole(folder, blobs, signal)))
			await git.must(
				folder,
				['add', '--renormalize', '--', ...paths.map((path) => `:(top,literal)${path}`)],
				{ signal }
			)
	}

	/**
	 * Refuses the commits that GripForge does not have yet and that hold a big file itself.
	 * @param known - branches of GripForge, the one that is sent to first
	 * @param keep - gives a second name to these commits, so that they are found again once undone
	 */
	async function assertCommits(
		folder: string,
		{ known, keep }: { known: string[]; keep: () => Promise<string | null> },
		signal: AbortSignal
	) {
		const args = ['rev-list', '--objects', 'HEAD', '--not', '--remotes=origin']
		const list = await git.must(folder, args, { signal, most: LONGEST_LIST })
		const blobs = list.split('\n').flatMap((line) => {
			const space = line.indexOf(' ')
			return space > 0 ? [{ id: line.slice(0, space), path: line.slice(space + 1) }] : []
		})
		const paths = await whole(folder, blobs, signal)
		if (paths.length === 0) return
		const [there] = known
		const base = there
			? (await git.run(folder, ['merge-base', 'HEAD', there], { signal })).out.trim()
			: ''
		// Neither touches a file. `git lfs migrate` would: it leaves pointers in the folder.
		const undo = base ? `git reset --soft ${base.slice(0, 12)}` : 'git update-ref -d HEAD'
		const kept = await keep()
		throw gitFailed(
			`nothing was sent: ${some(paths)} went into a commit without Git LFS, and would stay in the history for good. ` +
				`Run "${undo}": it undoes the commits that were not sent and changes no file${kept ? ` (they are kept in the branch ${kept})` : ''}. ` +
				'Then push again with a message'
		)
	}

	/** Paths of those that Git LFS should keep, and that are in Git as they are. */
	async function whole(folder: string, blobs: Blob[], signal: AbortSignal): Promise<string[]> {
		if (blobs.length === 0) return []
		const options = { signal, most: LONGEST_LIST }
		const sizes = (
			await git.must(folder, ['cat-file', '--batch-check=%(objecttype) %(objectsize)'], {
				...options,
				input: blobs.map(({ id }) => `${id}\n`).join('')
			})
		).split('\n')
		const large = blobs.filter(
			(_, i) => Number(/^blob (\d+)$/.exec(sizes[i] ?? '')?.[1] ?? 0) > LARGEST_POINTER
		)
		if (large.length === 0) return []
		// Each path, the name of the attribute, its value.
		const words = (
			await git.must(folder, ['check-attr', '-z', '--stdin', 'filter'], {
				...options,
				input: large.map(({ path }) => `${path}\0`).join('')
			})
		).split('\0')
		return large.flatMap(({ path }, i) => (words[i * 3 + 2] === 'lfs' ? [path] : []))
	}

	return { prepare, stage, send, assertCommits }
}

/** GripForge writes the list of the big files in it when a game is created. */
export async function usesLfs(folder: string) {
	const attributes = await readFile(join(folder, '.gitattributes'), 'utf8').catch(() => '')
	return /\bfilter=lfs\b/.test(attributes)
}

/** A few names, for an error. */
export const some = (files: string[]) =>
	[...files.slice(0, 5), ...(files.length > 5 ? ['…'] : [])].join(', ')
