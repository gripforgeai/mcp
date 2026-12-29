import { randomUUID } from 'node:crypto'
import {
	chmodSync,
	closeSync,
	lstatSync,
	mkdirSync,
	openSync,
	readFileSync,
	realpathSync,
	renameSync,
	rmSync,
	statSync,
	writeFileSync
} from 'node:fs'
import { dirname } from 'node:path'
import { settingsFailure } from './host.js'

/** Null when the file does not exist. */
export function readSettingsFile(path: string): string | null {
	try {
		return readFileSync(path, 'utf8')
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
		throw settingsFailure({
			en: `${path} could not be read.`,
			fr: `${path} n'a pas pu être lu.`
		})
	}
}

/**
 * Replaces the file in one go, or leaves it as it was. `before` is what was read: an agent that is open may have
 * written its settings since then, and they would be lost.
 */
export function writeSettingsFile(path: string, before: string | null, after: string): void {
	if (readSettingsFile(path) !== before)
		throw settingsFailure(
			{
				en: `${path} has just been changed by another program. Nothing was written.`,
				fr: `${path} vient d'être modifié par un autre programme. Rien n'a été écrit.`
			},
			{ en: 'Run the command again.', fr: 'Relancez la commande.' }
		)
	let draft: string | undefined
	try {
		// Many people keep a link here, to a folder of settings: the link stays.
		// One that leads nowhere is refused by `realpathSync`, and not replaced.
		const isNew = !lstatSync(path, { throwIfNoEntry: false })
		const file = isNew ? path : realpathSync(path)
		// The replacement would get round a file that is read only.
		if (!isNew) closeSync(openSync(file, 'r+'))
		const mode = isNew ? 0o600 : statSync(file).mode & 0o777
		draft = `${file}.${randomUUID()}.tmp`
		mkdirSync(dirname(file), { recursive: true })
		writeFileSync(draft, after, { mode, flag: 'wx' })
		// The mode given above goes through the umask.
		chmodSync(draft, mode)
		renameSync(draft, file)
	} catch {
		if (draft) rmSync(draft, { force: true })
		throw settingsFailure({
			en: `${path} could not be written. It is as it was.`,
			fr: `${path} n'a pas pu être écrit. Il est resté tel quel.`
		})
	}
}
