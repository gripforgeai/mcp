// What Git leaves in a file that both sides changed. `git add` hides it from Git itself: only the text says it then.
import { gitFailed, lastWords, type Git } from './git.js'

/** The two letters of `git status` for a file in conflict. */
const UNMERGED = /^(?:DD|AU|UD|UA|DU|AA|UU) /
const FENCE = '^ {0,3}(`{3}|~{3})'

export function createConflicts(git: Pick<Git, 'run' | 'must'>) {
	/**
	 * Files that would go to GripForge with a conflict in them.
	 * @param from - what is sent: the last commit, or the folder when everything in it is about to be committed
	 * @param known - what GripForge already has: what was there before is not refused
	 */
	return async (
		folder: string,
		{ from, known }: { from: 'HEAD' | 'folder'; known: string[] },
		signal: AbortSignal
	): Promise<string[]> => {
		const found = new Set<string>()
		if (from === 'folder') {
			const status = await git.must(folder, ['status', '--porcelain', '-z', '--no-renames'], {
				signal
			})
			for (const line of status.split('\0')) if (UNMERGED.test(line)) found.add(line.slice(3))
		}
		const where = from === 'HEAD' ? ['HEAD'] : ['--untracked']
		// A file has the three marks, or it is not looked at: this one command reads the whole game.
		const marked = await grep(['-l', '-z', '--all-match', ...marks(), ...where])
		for (const name of marked.split('\0').filter(Boolean)) {
			const path = from === 'HEAD' ? name.slice('HEAD:'.length) : name
			const here = await countIn(where, path)
			if (here === 0 || found.has(path)) continue
			const before = await Promise.all(known.map((ref) => countIn([ref], path)))
			if (here > Math.max(0, ...before)) found.add(path)
		}
		return [...found].sort()

		async function countIn(where: string[], path: string) {
			const lines = await grep([
				'-h',
				...marks(),
				'-e',
				FENCE,
				...where,
				'--',
				`:(top,literal)${path}`
			])
			return countConflicts(lines.split('\n'), /\.(?:md|markdown|mdx)$/i.test(path))
		}

		/** Git answers 1, without a word, when it finds nothing. */
		async function grep(args: string[]) {
			const { ok, out, said } = await git.run(
				folder,
				['grep', '-I', '-E', '--no-color', '--no-line-number', '--no-column', ...args],
				{ signal }
			)
			if (!ok && said.trim()) throw gitFailed(lastWords(said))
			return out
		}
	}
}

const marks = () => ['^<{7} .', '^={7}', '^>{7} .'].flatMap((mark) => ['-e', mark])

/**
 * Whole conflicts only: `<<<<<<< name`, `=======` alone, `>>>>>>> name`, in this order, from the first column. A line of
 * `=` under a title is not one, nor an example between the fences of a Markdown page.
 */
function countConflicts(lines: string[], isMarkdown: boolean): number {
	let conflicts = 0
	let next: '<' | '=' | '>' = '<'
	let fence = ''
	for (const line of lines) {
		const mark = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1]
		if (isMarkdown && mark) {
			if (!fence) fence = mark
			else if (mark.startsWith(fence)) fence = ''
		} else if (/^<{7} ./.test(line)) next = fence ? '<' : '='
		else if (next === '=' && /^={7}\r?$/.test(line)) next = '>'
		else if (next === '>' && /^>{7} ./.test(line)) {
			conflicts++
			next = '<'
		}
	}
	return conflicts
}
