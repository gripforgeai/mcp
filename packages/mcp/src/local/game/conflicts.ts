// What Git leaves in a file that both sides changed. `git add` hides it from Git itself: only the text says it then.
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { gitFailed, lastWords, type Git } from './git.js'

/** The two letters of `git status` for a file in conflict. */
const UNMERGED = /^(?:DD|AU|UD|UA|DU|AA|UU) /
/** A file with the three marks is read whole. */
const LARGEST_TEXT = 256 * 1024 * 1024
/** Characters of paths in one command: Windows takes 32,767 in all. */
const LONGEST_PATHS = 16_000

interface Conflict {
	text: string
	/** Alone in a code block of a Markdown page, as somebody who explains Git writes it. */
	isExample: boolean
}

/** The files in the folder, or a commit. */
type Place = { folder: true } | { commit: string }

export function createConflicts(git: Pick<Git, 'run' | 'must'>) {
	/**
	 * Files that would go to GripForge with a conflict in them.
	 * @param from - what is sent: the last commit, or the folder when everything in it is about to be committed
	 * @param known - what GripForge already has: a conflict that was there before, in any file, is not refused
	 */
	return async (
		folder: string,
		{ from, known }: { from: 'HEAD' | 'folder'; known: string[] },
		signal: AbortSignal
	): Promise<string[]> => {
		const local = (args: string[], most?: number) => git.run(folder, args, { signal, most })
		const found = new Set(from === 'folder' ? await unmerged() : [])
		const place: Place = from === 'folder' ? { folder: true } : { commit: 'HEAD' }
		const here = await conflictsIn(place)
		if (here.size === 0) return [...found].sort()

		const before = new Set<string>()
		for (const commit of known)
			for (const conflicts of (await conflictsIn({ commit })).values())
				for (const { text } of conflicts) before.add(text)
		for (const [path, conflicts] of here) {
			const added = conflicts.filter(({ text }) => !before.has(text))
			if (added.length === 0) continue
			if (added.some(({ isExample }) => !isExample) || (await mayBeOfGit(path, added)))
				found.add(path)
		}
		return [...found].sort()

		async function unmerged() {
			const args = ['status', '--porcelain', '-z', '--no-renames']
			const status = await git.must(folder, args, { signal })
			return status
				.split('\0')
				.filter((line) => UNMERGED.test(line))
				.map((line) => line.slice(3))
		}

		/** The conflicts of each file that has one. */
		async function conflictsIn(place: Place): Promise<Map<string, Conflict[]>> {
			const paths = new Set(await marked(place, '-I', []))
			// Git takes a file whose attributes refuse a diff for a binary one, whatever it holds.
			const undiffed = await local(
				'ls-files -z --cached --others --exclude-standard -- :(attr:-diff)'.split(' ')
			)
			for (const some of inParts(undiffed.ok ? undiffed.out.split('\0') : []))
				for (const path of await marked(place, '-a', some)) paths.add(path)
			const all = new Map<string, Conflict[]>()
			for (const path of paths) {
				const conflicts = conflictsOf(path, await textOf(place, path))
				if (conflicts.length > 0) all.set(path, conflicts)
			}
			return all
		}

		/** Files that hold the three marks, somewhere. Git answers 1, without a word, when there is none. */
		async function marked(place: Place, binary: '-I' | '-a', paths: string[]) {
			const { ok, out, said } = await local([
				'grep',
				...['-l', '-z', '-E', '--no-color', '--all-match', binary],
				...['^<{7} .', '^={7}', '^>{7} .'].flatMap((mark) => ['-e', mark]),
				...('commit' in place ? [place.commit] : ['--untracked']),
				'--',
				...paths.map((path) => `:(top,literal)${path}`)
			])
			if (!ok && said.trim()) throw gitFailed(lastWords(said))
			const start = 'commit' in place ? place.commit.length + 1 : 0
			return out
				.split('\0')
				.filter(Boolean)
				.map((name) => name.slice(start))
		}

		/** Empty when this commit does not have the file. */
		async function textOf(place: Place, path: string) {
			if ('folder' in place) return readFile(join(folder, path), 'utf8')
			return (await local(['cat-file', 'blob', `${place.commit}:${path}`], LARGEST_TEXT)).out
		}

		/** Whether a merge may have written these examples. Without a proof that it did not: yes. */
		async function mayBeOfGit(path: string, added: Conflict[]) {
			for (const head of ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD'])
				if ((await local(['rev-parse', '--verify', '-q', head])).ok) return true
			// REBASE_HEAD stays after a rebase that is over; these folders do not.
			for (const name of ['rebase-merge', 'rebase-apply']) {
				const { out } = await local(['rev-parse', '--git-path', name])
				if (existsSync(resolve(folder, out.trim()))) return true
			}
			// What was in conflict before the last `git add`.
			const { out: settled } = await local(['ls-files', '--resolve-undo', '-z'])
			if (settled.split('\0').some((line) => line.endsWith(`\t${path}`))) return true
			const sent = ['HEAD', ...known.map((ref) => `^${ref}`)]
			const { ok, out } = await local(['rev-list', '--merges', '--parents', ...sent])
			// No commit yet: no merge either.
			for (const line of ok ? out.split('\n').filter(Boolean) : []) {
				const [merge, ...parents] = await Promise.all(
					line.split(' ').map(async (commit) => {
						const conflicts = conflictsOf(path, await textOf({ commit }, path))
						return conflicts.map(({ text }) => text)
					})
				)
				const ofParents = new Set(parents.flat())
				if (added.some(({ text }) => merge?.includes(text) && !ofParents.has(text)))
					return true
			}
			return false
		}
	}
}

function* inParts(paths: string[]): Generator<string[]> {
	let part: string[] = []
	let length = 0
	for (const path of paths.filter(Boolean)) {
		if (part.length > 0 && length + path.length > LONGEST_PATHS) {
			yield part
			part = []
			length = 0
		}
		part.push(path)
		length += path.length + 20
	}
	if (part.length > 0) yield part
}

/**
 * Whole conflicts only: `<<<<<<< name`, `=======` alone, `>>>>>>> name`, in this order, from the first column. A line of
 * `=` under a title is not one.
 */
function conflictsOf(path: string, text: string): Conflict[] {
	if (text.slice(0, 8000).includes('\0')) return []
	const lines = text.split(/\r?\n/)
	const conflicts: { start: number; end: number }[] = []
	let start = -1
	let isHalf = false
	for (const [i, line] of lines.entries())
		if (/^<{7} ./.test(line)) {
			start = i
			isHalf = false
		} else if (start >= 0 && !isHalf && /^={7}$/.test(line)) isHalf = true
		else if (isHalf && /^>{7} ./.test(line)) {
			conflicts.push({ start, end: i })
			start = -1
			isHalf = false
		}
	const isInside = (i: number) => conflicts.some(({ start, end }) => i >= start && i <= end)
	const examples = /\.(?:md|markdown|mdx)$/i.test(path) ? codeBlocks(lines, isInside) : []
	return conflicts.map(({ start, end }) => ({
		text: lines.slice(start, end + 1).join('\n'),
		isExample: examples.some(
			(block) =>
				start > block.start &&
				end < block.end &&
				lines
					.slice(block.start + 1, block.end)
					.every((line, i) => !line.trim() || isInside(block.start + 1 + i))
		)
	}))
}

/** Code blocks of a Markdown page, from one fence to the other. A fence inside a conflict may be of one side only. */
function codeBlocks(lines: string[], isInside: (line: number) => boolean) {
	const blocks: { start: number; end: number }[] = []
	let open: { start: number; fence: string } | null = null
	for (const [i, line] of lines.entries()) {
		const [, fence, more] = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line) ?? []
		if (!fence || isInside(i)) continue
		if (!open) open = { start: i, fence }
		else if (fence.startsWith(open.fence) && !more?.trim()) {
			blocks.push({ start: open.start, end: i })
			open = null
		}
	}
	return blocks
}
