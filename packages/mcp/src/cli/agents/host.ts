import { homedir } from 'node:os'
import { CliError, EXIT, type Cli, type Text } from '../cli.js'

/** The computer, as these commands see it: a test gives another one, and never reaches the real settings. */
export interface Host {
	env: NodeJS.ProcessEnv
	home: string
	platform: NodeJS.Platform
	/** How an agent starts the program: complete paths, so that it does not depend on a folder. */
	server: { command: string; args: string[] }
}

export const hostOf = (cli: Pick<Cli, 'env' | 'server'>): Host => ({
	env: cli.env,
	home: homedir(),
	platform: process.platform,
	server: { command: process.execPath, args: [cli.server] }
})

export const hasKey = ({ env }: Host) => Boolean(env.GRIPFORGE_API_KEY?.trim())

/** The settings of an agent cannot be used as they are. Nothing was changed. */
export const settingsFailure = (text: Text, fix?: Text) =>
	new CliError(EXIT.failed, 'agent.settings', text, fix)
