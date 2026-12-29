// The folder of the SDK on this computer. Each installed version is a folder of its own, complete or absent. Next to
// them, `.work` holds what is being downloaded or opened, and `.projects` which version each project uses.
import { createHash, randomUUID } from 'node:crypto'
import {
	chmod,
	link,
	lstat,
	lutimes,
	mkdir,
	open,
	readdir,
	readFile,
	readlink,
	rename,
	rm,
	writeFile
} from 'node:fs/promises'
import { hostname } from 'node:os'
import { join } from 'node:path'
import { setTimeout } from 'node:timers/promises'
import { LocalFailure, systemCode } from '../tool.js'

export interface Installed {
	id: string
	kind: 'version' | 'branch'
	tag: string
	path: string
	installedAt: string
	size: number
}

/** Written in the folder of a version before it takes its place: a folder without it is not one of ours. */
export const RECORD = 'gripforge-install.json'
/** A version that is installed: never a path, nor one of the folders that start with a dot. */
const ID = /^(?!\.)[\w.@+-]{1,210}$/
/** An answer that is kept, or its draft. */
const ANSWER = /^[a-z]+-[0-9a-f]{16}\.json(?:\.[0-9a-f-]{36})?$/
const ANSWERS = 20
const DATE = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/
/**
 * A lock is touched by its owner. When this computer cannot see that program, because it runs on another one or in a
 * container, a lock that was not touched for this long, in milliseconds, is abandoned.
 */
const ABANDONED = 60_000
const HEARTBEAT = 5_000
const LOOK_AGAIN = 300

/** Another program took the lock, during a silence of this one: what is being written may no longer be used. */
export class LockLost extends Error {}

export interface Lock {
	/** Aborted when the lock is lost. */
	signal: AbortSignal
	/** Throws when another program took it. */
	assertHeld(): Promise<void>
}

export type Store = ReturnType<typeof createStore>

export function createStore(folder: string) {
	const work = join(folder, '.work')
	const projects = join(folder, '.projects')
	const answers = join(folder, '.answers')
	const placeOf = (project: string) =>
		join(projects, `${createHash('sha256').update(project).digest('hex')}.json`)

	async function read(id: string): Promise<Installed | null> {
		if (!ID.test(id)) return null
		const path = join(folder, id)
		const record = await readJson(join(path, RECORD))
		if (record?.id !== id) return null
		const { kind, tag, installed_at: installedAt, size } = record
		const isWhole =
			(kind === 'branch' || kind === 'version') &&
			typeof tag === 'string' &&
			ID.test(tag) &&
			typeof installedAt === 'string' &&
			DATE.test(installedAt) &&
			Number.isSafeInteger(size)
		return isWhole ? { id, kind, tag, path, installedAt, size: size as number } : null
	}

	/**
	 * Makes one of the folders that start with a dot. A link in its place goes, without what it points to; anything else is
	 * not ours, and stays.
	 */
	async function ownFolder(path: string) {
		await mkdir(folder, { recursive: true })
		const entry = await lstat(path).catch(() => null)
		if (entry?.isSymbolicLink()) await rm(path, { force: true })
		else if (entry && !entry.isDirectory()) throw taken(path)
		await mkdir(path, { recursive: true })
	}

	return {
		folder,
		pathOf: (id: string) => join(folder, id),
		draftOf: (id: string) => join(work, `${id}.tar.gz`),
		prepare: () => ownFolder(work),

		/** What is already in the place of a version without being one that was completed: not ours to delete. */
		async assertFree(id: string) {
			const path = join(folder, id)
			const isAbsent = await lstat(path).then(
				() => false,
				(error: unknown) => systemCode(error) === 'ENOENT'
			)
			if (isAbsent) return
			// A link, even to nothing or to an empty folder, is something too.
			const isFolder = await lstat(path).then((entry) => entry.isDirectory())
			if (!isFolder || (await readdir(path)).length > 0) throw taken(path)
		},

		/** An empty folder to open an archive into, for this program alone. Under the lock: those left before go. */
		async openingOf(id: string): Promise<string> {
			const start = `${id}.open-`
			for (const name of await readdir(work))
				if (name.startsWith(start))
					await rm(join(work, name), { recursive: true, force: true })
			const path = join(work, `${start}${randomUUID()}`)
			await mkdir(path)
			return path
		},
		read,

		/** From the last installed to the first. */
		async list(): Promise<Installed[]> {
			const names = await readdir(folder).catch(() => [])
			const found = await Promise.all(names.filter((name) => !name.startsWith('.')).map(read))
			return found
				.filter((version) => version !== null)
				.sort((a, b) => b.installedAt.localeCompare(a.installedAt))
		},

		/** Puts an opened version in its place, in one step. */
		async settle(opened: string, version: Omit<Installed, 'path' | 'installedAt'>, lock: Lock) {
			const { id, kind, tag, size } = version
			const record = { id, kind, tag, size, installed_at: new Date().toISOString() }
			const text = `${JSON.stringify(record, null, 2)}\n`
			await writeFile(join(opened, RECORD), text, { flag: 'wx' })
			await lock.assertHeld()
			await rename(opened, join(folder, id))
		},

		/** The version that a project uses, by its real path. */
		async versionOf(project: string): Promise<string | null> {
			const record = await readJson(placeOf(project))
			return typeof record?.version === 'string' ? record.version : null
		},

		async keepVersion(project: string, version: string) {
			await ownFolder(projects)
			const place = placeOf(project)
			const draft = `${place}.${randomUUID()}`
			await writeFile(draft, `${JSON.stringify({ project, version })}\n`)
			await rename(draft, place)
		},

		/**
		 * Keeps a whole answer for the agent to read, one for each command and project, for this user alone. The oldest ones
		 * go. Gives its path.
		 */
		async keepAnswer(command: string, project: string, answer: unknown): Promise<string> {
			await ownFolder(answers)
			await chmod(answers, 0o700)
			const name = createHash('sha256').update(project).digest('hex').slice(0, 16)
			const place = join(answers, `${command}-${name}.json`)
			const draft = `${place}.${randomUUID()}`
			const text = `${JSON.stringify(answer, null, 2)}\n`
			await writeFile(draft, text, { flag: 'wx', mode: 0o600 })
			await rename(draft, place)
			await removeOldest(answers)
			return place
		},

		/** Runs `use` while no other program does it for the same version. Waits for its turn. */
		async withLock<T>(
			id: string,
			signal: AbortSignal,
			use: (lock: Lock) => Promise<T>
		): Promise<T> {
			const path = join(work, `${id}.lock`)
			const owner = JSON.stringify({
				pid: process.pid,
				started: await startOf(process.pid),
				place: await placeOfPrograms(),
				token: randomUUID()
			})
			while (!(await takeLock(path, owner)))
				await setTimeout(LOOK_AGAIN, undefined, { signal })
			const isHeld = async () => (await readFile(path, 'utf8').catch(() => null)) === owner
			const lost = new AbortController()
			const alive = setInterval(() => {
				const now = new Date()
				void isHeld().then((held) =>
					held ? lutimes(path, now, now).catch(() => {}) : lost.abort(new LockLost())
				)
			}, HEARTBEAT)
			alive.unref()
			try {
				return await use({
					signal: lost.signal,
					async assertHeld() {
						if (!(await isHeld())) throw new LockLost()
					}
				})
			} finally {
				clearInterval(alive)
				// Only its own: another program may have taken a lock that looked abandoned.
				if (await isHeld()) await rm(path, { force: true }).catch(() => {})
			}
		}
	}
}

async function takeLock(path: string, owner: string): Promise<boolean> {
	try {
		const file = await open(path, 'wx')
		try {
			await file.writeFile(owner)
		} finally {
			await file.close()
		}
		return true
	} catch (error) {
		if (systemCode(error) !== 'EEXIST') throw error
	}
	const holder = await holderOf(path)
	if (!holder?.isAbandoned) return false
	// Moved away first, which only one program can do; put back when it is no longer the one that was looked at.
	const aside = `${path}.${randomUUID()}`
	try {
		await rename(path, aside)
	} catch {
		return false
	}
	// Linked, not moved: a lock taken in the meantime is not written over.
	if ((await readFile(aside, 'utf8').catch(() => null)) !== holder.owner)
		await link(aside, path).catch(() => {})
	await rm(aside, { recursive: true, force: true })
	return false
}

async function holderOf(path: string) {
	try {
		const { mtimeMs } = await lstat(path)
		const owner = await readFile(path, 'utf8').catch(() => null)
		const { pid, started, place } = parsed(owner ?? '') ?? {}
		const isHere = typeof pid === 'number' && place === (await placeOfPrograms())
		// A program that is here holds its lock as long as it runs, also when the computer sleeps.
		const isAbandoned = isHere
			? !isRunning(pid) || (await isDead(pid)) || (await startOf(pid)) !== started
			: Date.now() - mtimeMs > ABANDONED
		return { owner, isAbandoned }
	} catch {
		return null
	}
}

/** Where the number of a program means something: this computer since it was started, and the container if there is one. */
async function placeOfPrograms(): Promise<string> {
	const [boot, space] = await Promise.all([
		readFile('/proc/sys/kernel/random/boot_id', 'utf8').catch(() => ''),
		readlink('/proc/self/ns/pid').catch(() => '')
	])
	return [hostname(), boot.trim(), space].join(' ')
}

/** When a program was started, in ticks: its number may be given again to another one. Null when the system does not say. */
const startOf = async (pid: number) => (await statOf(pid))[19] ?? null

/** Ended, but still listed because the program that started it has not looked at its end. */
const isDead = async (pid: number) => ['Z', 'X'].includes((await statOf(pid))[0] ?? '')

/** What Linux says of a program, from its state. Its name comes before, between brackets, and may hold spaces. */
async function statOf(pid: number): Promise<string[]> {
	const text = await readFile(`/proc/${pid}/stat`, 'utf8').catch(() => '')
	return text.slice(text.lastIndexOf(')') + 2).split(' ')
}

const taken = (path: string) => new LocalFailure({ code: 'sdk.folder_taken', detail: path })

/** Leaves the latest answers. Only files that this program names so are looked at. */
async function removeOldest(answers: string) {
	const names = (await readdir(answers)).filter((name) => ANSWER.test(name))
	const dated = await Promise.all(
		names.map(async (name) => {
			const path = join(answers, name)
			return {
				path,
				age: await lstat(path).then(
					({ mtimeMs }) => mtimeMs,
					() => 0
				)
			}
		})
	)
	const oldest = dated.sort((a, b) => b.age - a.age).slice(ANSWERS)
	await Promise.all(oldest.map(({ path }) => rm(path, { force: true })))
}

function isRunning(pid: number): boolean {
	try {
		process.kill(pid, 0)
		return true
	} catch (error) {
		// The program of someone else is running too.
		return systemCode(error) === 'EPERM'
	}
}

const readJson = async (path: string) => parsed(await readFile(path, 'utf8').catch(() => ''))

function parsed(text: string): Record<string, unknown> | null {
	try {
		const value = JSON.parse(text)
		return value && typeof value === 'object' ? value : null
	} catch {
		return null
	}
}
