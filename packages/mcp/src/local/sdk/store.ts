// The folder of the SDK on this computer. Each installed version is a folder of its own, complete or absent. Next to
// them, `.work` holds what is being downloaded or opened, and `.projects` which version each project uses.
import { createHash, randomUUID } from 'node:crypto'
import {
	mkdir,
	open,
	readdir,
	readFile,
	rename,
	rm,
	stat,
	utimes,
	writeFile
} from 'node:fs/promises'
import { hostname } from 'node:os'
import { join } from 'node:path'
import { setTimeout } from 'node:timers/promises'
import { systemCode } from '../tool.js'

export interface Installed {
	id: string
	kind: 'version' | 'branch'
	tag: string
	path: string
	installedAt: string
	size: number
}

/** Written in the folder of a version before it takes its place: a folder without it is not one of ours. */
const RECORD = 'gripforge-install.json'
/** A version that is installed: never a path, nor one of the folders that start with a dot. */
const ID = /^(?!\.)[\w.@+-]{1,210}$/
/** A lock is kept alive by its owner. One that nobody has touched for this long, in milliseconds, is abandoned. */
const ABANDONED = 60_000
const HEARTBEAT = 5_000
const LOOK_AGAIN = 300

export type Store = ReturnType<typeof createStore>

export function createStore(folder: string) {
	const work = join(folder, '.work')
	const projects = join(folder, '.projects')
	const placeOf = (project: string) =>
		join(projects, `${createHash('sha256').update(project).digest('hex')}.json`)

	async function read(id: string): Promise<Installed | null> {
		if (!ID.test(id)) return null
		const path = join(folder, id)
		const record = await readJson(join(path, RECORD))
		if (record?.id !== id) return null
		const { kind, tag, installed_at, size } = record
		return {
			id,
			kind: kind === 'branch' ? 'branch' : 'version',
			tag: String(tag),
			path,
			installedAt: String(installed_at),
			size: Number(size)
		}
	}

	return {
		folder,
		pathOf: (id: string) => join(folder, id),
		draftOf: (id: string) => join(work, `${id}.tar.gz`),
		openedOf: (id: string) => join(work, id),
		prepare: () => mkdir(work, { recursive: true }),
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
		async settle(opened: string, version: Omit<Installed, 'path' | 'installedAt'>) {
			const { id, kind, tag, size } = version
			const record = { id, kind, tag, size, installed_at: new Date().toISOString() }
			await writeFile(join(opened, RECORD), `${JSON.stringify(record, null, 2)}\n`)
			// What is there without a record was never complete: this program did not write it.
			await rename(opened, join(folder, id))
		},

		/** The version that a project uses, by its real path. */
		async versionOf(project: string): Promise<string | null> {
			const record = await readJson(placeOf(project))
			return typeof record?.version === 'string' ? record.version : null
		},

		async keepVersion(project: string, version: string) {
			await mkdir(projects, { recursive: true })
			const place = placeOf(project)
			const draft = `${place}.${randomUUID()}`
			await writeFile(draft, `${JSON.stringify({ project, version })}\n`)
			await rename(draft, place)
		},

		/** Runs `use` while no other program does it for the same version. Waits for its turn. */
		async withLock<T>(id: string, signal: AbortSignal, use: () => Promise<T>): Promise<T> {
			const path = join(work, `${id}.lock`)
			const owner = JSON.stringify({
				pid: process.pid,
				host: hostname(),
				token: randomUUID()
			})
			while (!(await takeLock(path, owner)))
				await setTimeout(LOOK_AGAIN, undefined, { signal })
			const alive = setInterval(() => {
				const now = new Date()
				utimes(path, now, now).catch(() => {})
			}, HEARTBEAT)
			alive.unref()
			try {
				return await use()
			} finally {
				clearInterval(alive)
				// Only its own: another program may have taken a lock that looked abandoned.
				if ((await readFile(path, 'utf8').catch(() => null)) === owner)
					await rm(path, { force: true }).catch(() => {})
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
	if ((await readFile(aside, 'utf8').catch(() => null)) === holder.owner) await rm(aside)
	else await rename(aside, path).catch(() => {})
	return false
}

async function holderOf(path: string) {
	try {
		const [owner, { mtimeMs }] = await Promise.all([readFile(path, 'utf8'), stat(path)])
		const { pid, host } = parsed(owner) ?? {}
		const isGone = host === hostname() && typeof pid === 'number' && !isRunning(pid)
		return { owner, isAbandoned: isGone || Date.now() - mtimeMs > ABANDONED }
	} catch {
		return null
	}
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
