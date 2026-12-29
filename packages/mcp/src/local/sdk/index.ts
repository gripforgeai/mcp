// The three tools of the SDK of games: what there is, installing a version, running one of its commands. They never call
// the hosted server, and need no key.
import { realpath, stat } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, resolve } from 'node:path'
import type { ToolInput, ToolOutput } from '#generated/types.js'
import type { HttpClient } from '@gripforgeai/mcp-core'
import {
	LocalFailure,
	systemCode,
	wrongArgument,
	type LocalContext,
	type LocalTool
} from '../tool.js'
import { TRANSFER_LIMITS, type TransferLimits } from '../transfer.js'
import { createChannel, idOf, labelOf, variantOf, type Channel, type Version } from './channel.js'
import { createInstaller, type InstallerOptions } from './install.js'
import { createRunner, type Answer } from './run.js'
import { shortened } from './shorten.js'
import { createStore, type Installed } from './store.js'

export interface SdkOptions {
	http: HttpClient
	/** Where the versions are published, with a `/` at the end. */
	address: URL
	/** Where they are installed. */
	folder: string
	env?: NodeJS.ProcessEnv
	/** As `linux-x64`. */
	system?: string
	limits?: TransferLimits
	roomIn?: InstallerOptions['roomIn']
	/** How long one call follows a download, in milliseconds. Some clients give up a call after 60 seconds. */
	patience?: number
}

export type Sdk = ReturnType<typeof createSdk>

const LOOK_AGAIN_S = 5
/** Between two words about a download that is followed, in milliseconds. */
const FOLLOW_EVERY = 3000
const LONGEST_URL = 2000
/** Versions whose size is read: each one is a request. */
const SIZES = 10
/** Versions that one answer shows. */
const SHOWN = 20

export function createSdk({
	http,
	address,
	folder,
	env = process.env,
	system = `${process.platform}-${process.arch}`,
	limits = TRANSFER_LIMITS,
	roomIn,
	patience = 25_000
}: SdkOptions) {
	const channel = createChannel(http, address)
	const store = createStore(folder)
	const installer = createInstaller({ http, store, limits, ...(roomIn && { roomIn }) })
	const runner = createRunner(env)
	const variant = variantOf(system)
	const unsupported = (detail = system) =>
		new LocalFailure({ code: 'sdk.system_unsupported', detail })

	async function list(warningOf: LocalContext['warningOf'], signal: AbortSignal) {
		const installed = await store.list()
		const warnings: ToolOutput<'sdk_list'>['warnings'] = []
		let published: Channel = { current: null, versions: [] }
		try {
			published = await channel.read(signal)
		} catch (error) {
			// What is installed can still be used.
			if (!(error instanceof LocalFailure)) throw error
			const { code, detail } = error.failure
			warnings.push(warningOf(code, detail ?? ''))
		}
		const { current } = published
		const versions = published.versions.filter(
			({ tag }, index) => index < SHOWN || tag === current
		)
		for (const [name, shown, all] of [
			['available', versions.length, published.versions.length],
			['installed', Math.min(installed.length, SHOWN), installed.length]
		] as const)
			if (shown < all)
				warnings.push(warningOf('sdk.versions_left_out', `${name}: ${shown} of ${all}`))
		const sizeOf = async (version: Version, index: number) => {
			if (!variant || (index >= SIZES && version.tag !== current)) return null
			const archive = await channel.archiveOf(version, variant, signal).catch(() => null)
			return archive?.size ?? null
		}
		const sizes = await Promise.all(versions.map(sizeOf))
		signal.throwIfAborted()
		return {
			supported: variant !== null,
			folder,
			available: versions.map((version, index) => ({
				version: version.tag,
				kind: version.kind,
				current: version.tag === current,
				built_at: version.builtAt,
				size_bytes: sizes[index]!,
				installed: installed.some(({ id }) => id === idOf(version))
			})),
			installed: installed.slice(0, SHOWN).map(({ id, path, installedAt }) => ({
				version: id,
				path,
				installed_at: installedAt
			})),
			running: runner.demos().map(({ project, answer }) => ({
				project,
				url: String(answer.url).slice(0, LONGEST_URL)
			})),
			warnings
		}
	}

	/** @param follow told from time to time how far the download is, while the call waits for it */
	async function download(
		{ version: asked }: ToolInput<'sdk_download'>,
		signal: AbortSignal,
		follow?: (version: string, received: number, size: number) => void
	) {
		// Before any request.
		if (!variant) throw unsupported()
		const name = asked?.trim()
		// A build of a branch, or a frozen version: nothing to ask for when it is there.
		const present = name ? await store.read(name) : null
		if (present) return installedNow(present)
		const version = choose(await channel.read(signal), name)
		const archive = await channel.archiveOf(version, variant, signal)
		if (!archive) throw unsupported(`${version.tag}, ${system}`)
		const { id, size } = archive
		const already = await store.read(id)
		if (already) {
			installer.forget(id)
			return installedNow(already)
		}
		const installation = installer.start(archive)
		signal.addEventListener('abort', installation.cancel, { once: true })
		const received = async () => Math.min(size, await installation.received())
		const told =
			follow &&
			setInterval(() => {
				received().then(
					(bytes) => follow(id, bytes, size),
					() => {}
				)
			}, FOLLOW_EVERY)
		try {
			const late = new Promise<'late'>((done) => {
				setTimeout(done, patience, 'late').unref()
			})
			if ((await Promise.race([installation.done, late])) === 'late')
				return {
					version: id,
					status: 'downloading' as const,
					path: store.pathOf(id),
					size_bytes: size,
					received_bytes: await received(),
					poll_after_s: LOOK_AGAIN_S,
					warnings: []
				}
		} catch (error) {
			installer.forget(id)
			throw error
		} finally {
			clearInterval(told)
			signal.removeEventListener('abort', installation.cancel)
		}
		installer.forget(id)
		const done = await store.read(id)
		if (!done) throw new LocalFailure({ code: 'file.write_failed', detail: store.pathOf(id) })
		return installedNow(done)
	}

	async function run(
		input: ToolInput<'sdk_run'>,
		warningOf: LocalContext['warningOf'],
		signal: AbortSignal
	) {
		/** The answer as it is, or its beginning when an agent could not read it all. */
		async function answered(version: string, answer: Answer) {
			const short = shortened(answer)
			if (!short) return { version, result: answer, warnings: [] }
			const place = await store
				.keepAnswer(input.command, input.project ?? '', http.hideKey(answer))
				.catch(() => 'it could not be written')
			return { version, result: short, warnings: [warningOf('sdk.answer_cut', place)] }
		}
		const { command, mode, virtual_input: joypad } = input
		if (command === 'stop') {
			const project = input.project && (await projectAt(input.project))
			const stopped = await runner.stop(project)
			const result = {
				command,
				ok: true,
				stopped: stopped.map(({ project: path, answer }) => ({
					project: path,
					url: answer.url
				}))
			}
			return { version: stopped[0]?.version ?? null, result, warnings: [] }
		}
		if (mode !== undefined && command !== 'demo')
			throw wrongArgument('mode', 'is only for the command demo')
		if (joypad !== undefined && command !== 'new')
			throw wrongArgument('virtual_input', 'is only for the command new')
		if (!variant) throw unsupported()
		if (command === 'list') {
			if (input.project !== undefined)
				throw wrongArgument('project', 'is not for the command list')
			const version = await versionFor(input.version)
			return answered(version.id, await runner.run(version, ['list'], signal))
		}
		if (input.project === undefined)
			throw wrongArgument('project', `is needed by the command ${command}`)
		const project = await projectAt(input.project)
		const playing =
			command === 'demo' && runner.demos().find((demo) => demo.project === project)
		if (playing) return answered(playing.version, playing.answer)
		const kept = command === 'new' ? null : await store.versionOf(project)
		const version = await versionFor(input.version, kept ?? undefined)
		const answer =
			command === 'demo'
				? (
						await runner.play(
							version,
							project,
							['demo', project, `--${mode ?? 'dev'}`, '--no-open', '--port', '0'],
							signal
						)
					).answer
				: await runner.run(
						version,
						[command, project, ...(joypad ? ['--virtual-input'] : [])],
						signal
					)
		// A path without a project has no version to keep.
		const isProject = command === 'new' ? answer.ok : answer.code !== 'project_missing'
		if (isProject && kept !== version.id) await keep(project, version.id)
		return answered(version.id, answer)
	}

	/**
	 * The version that runs the project of a folder: the one it keeps, else the latest release. Nothing is written.
	 * @param isNew the project is about to be made: what a former one of the same folder kept does not count
	 */
	async function projectVersion(folder: string, isNew = false) {
		if (!variant) throw unsupported()
		const project = await projectAt(folder)
		const kept = isNew ? null : await store.versionOf(project)
		return { project, kept, version: await versionFor(undefined, kept ?? undefined) }
	}

	/** Moves the project of a folder to an installed version. */
	async function use(asked: string, folder: string) {
		if (!variant) throw unsupported()
		const project = await projectAt(folder)
		const version = await versionFor(asked)
		await keep(project, version.id)
		return { project, version }
	}

	async function keep(project: string, version: string) {
		await store.keepVersion(project, version).catch((error: unknown) => {
			const place = error instanceof LocalFailure ? error.failure.detail : undefined
			throw new LocalFailure({
				code: 'file.write_failed',
				detail: place ?? systemCode(error)
			})
		})
	}

	/** @param kept version of the project: another one is never taken in its place without being asked. */
	async function versionFor(asked: string | undefined, kept?: string): Promise<Installed> {
		const name = asked?.trim() ?? kept
		if (name !== undefined) {
			const exact = await store.read(name).catch(() => null)
			if (exact) return exact
		}
		const installed = await store.list()
		const releases = installed.filter(({ kind }) => kind === 'version')
		const found =
			name === undefined
				? (releases.sort(newestFirst)[0] ?? installed[0])
				: installed.find(({ tag }) => tag === labelOf(name) || tag === `v${name}`)
		if (found) return found
		throw new LocalFailure({
			code: 'sdk.not_installed',
			detail: name ?? 'no version is installed'
		})
	}

	return {
		list,
		download,
		run,
		/** Settles once no game is served any more. */
		ended: runner.ended,
		projectVersion,
		use,
		keep,
		/** Versions on this computer, from the last installed to the first. */
		installed: store.list,
		supported: variant !== null,
		/** Nothing goes on without this program: no download, no game served. */
		close() {
			installer.close()
			runner.close()
		}
	}
}

/** The tools, as the others of this computer. The SDK is only used once one is called. */
export function createSdkTools({ sdk, warningOf }: LocalContext): {
	sdk_list: LocalTool<'sdk_list'>
	sdk_download: LocalTool<'sdk_download'>
	sdk_run: LocalTool<'sdk_run'>
} {
	return {
		sdk_list: (_input, signal) => sdk.list(warningOf, signal),
		sdk_download: (input, signal) => sdk.download(input, signal),
		sdk_run: (input, signal) => sdk.run(input, warningOf, signal)
	}
}

const installedNow = ({ id, path, size }: Installed) => ({
	version: id,
	status: 'installed' as const,
	path,
	size_bytes: size,
	received_bytes: size,
	poll_after_s: null,
	warnings: []
})

/** The current version, or the one that is named. A branch is only ever taken by its name. */
function choose({ current, versions }: Channel, name: string | undefined): Version {
	const found = versions.find(({ tag, kind }) =>
		name === undefined
			? tag === current && kind === 'version'
			: tag === name || tag === `v${name}` || (kind === 'branch' && tag === labelOf(name))
	)
	if (found) return found
	const known = versions.slice(0, 10).map(({ tag }) => tag)
	throw new LocalFailure({
		code: 'sdk.version_unknown',
		detail: `${name ?? 'no current version'}; there is: ${known.join(', ') || 'none'}`
	})
}

/** `v1.10.0` is after `v1.9.0`, and `v1.2.0` after `v1.2.0-rc.1`. */
function newestFirst(a: Installed, b: Installed): number {
	const compare = (x = '', y = '') => x.localeCompare(y, 'en', { numeric: true })
	const [release, before] = splitTag(a.tag)
	const [otherRelease, otherBefore] = splitTag(b.tag)
	const isFinal = Number(before === undefined) - Number(otherBefore === undefined)
	return compare(otherRelease, release) || -isFinal || compare(otherBefore, before)
}

const splitTag = (tag: string) => tag.split(/-(.*)/, 2)

/** The real path of the folder of a project, which may not be there yet: one project has one name. */
async function projectAt(path: string): Promise<string> {
	if (path.includes('\0')) throw wrongArgument('project', 'must not hold a null character')
	if (!isAbsolute(path)) throw wrongArgument('project', 'must be an absolute path')
	const whole = resolve(path)
	const real = await realpath(whole).catch(() => null)
	if (!real) {
		const parent = await realpath(dirname(whole)).catch(() => null)
		return parent ? join(parent, basename(whole)) : whole
	}
	if (!(await stat(real)).isDirectory()) throw wrongArgument('project', 'must be a folder')
	return real
}
