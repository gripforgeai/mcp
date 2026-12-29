import type { Cli } from '../cli.js'
import { AGENTS } from './agents.js'
import { NO_KEY, notInstalled } from './connect.js'
import { findProgram } from './find.js'
import { NAME, type Entry } from './formats.js'
import { hasKey, hostOf } from './host.js'
import { promptOf } from './prompt.js'
import { readSettingsFile } from './settings-file.js'
import { start } from './start.js'

export const NO_PROMPT = '--no-prompt'

/**
 * Starts an agent that is already installed, with GripForge connected for this time. Nothing is written, and the
 * arguments are passed on as they are.
 * @returns the exit code of the agent
 */
export async function launch(
	id: string,
	given: string[],
	cli: Cli,
	host = hostOf(cli)
): Promise<number> {
	const agent = AGENTS.find((one) => one.id === id)
	if (!agent?.program || !agent.launch) throw new Error(`no start for ${id}`)
	const program = findProgram(agent.program, host)
	if (!program) throw notInstalled(agent)
	const { connected, prompt, hasPrompt } = agent.launch
	const file = agent.file(host)
	const { settings, present } = settingsOf(file, agent.format)
	const own: string[] = []
	// The user has an entry of that name: two of them would be mixed.
	if (present)
		cli.note(
			cli.t({
				en: `gripforge: the entry "${NAME}" of ${file} is used.`,
				fr: `gripforge : l'entrée « ${NAME} » de ${file} est utilisée.`
			})
		)
	else own.push(...connected(agent.entry(host)))

	const without = given[0] === NO_PROMPT
	if (!without && hasPrompt?.(settings))
		cli.note(
			cli.t({
				en: `gripforge: ${file} has instructions of yours. They are kept, and those of GripForge are not added.`,
				fr: `gripforge : ${file} contient vos consignes. Elles sont gardées, et celles de GripForge ne sont pas ajoutées.`
			})
		)
	else if (!without) own.push(...prompt(promptOf(cli.manifest())))
	if (!hasKey(host)) cli.note(`gripforge: ${cli.t(NO_KEY)}`)
	return start(program, [...own, ...(without ? given.slice(1) : given)], { env: host.env })
}

/** A file that cannot be read here is the business of the agent, which says so itself. */
function settingsOf(file: string, format: (typeof AGENTS)[number]['format']) {
	try {
		const settings: Entry = format.parse(readSettingsFile(file) ?? '')
		return { settings, present: format.entry(settings) !== null }
	} catch {
		return { settings: {}, present: false }
	}
}
