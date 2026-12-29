// What the commands of `gripforge` share: their form, their texts, how they answer and how they fail.
import type { Settings } from '@gripforgeai/mcp-core'
import type { Manifest } from '@gripforgeai/mcp-contract'
import type { Program } from '../program.js'

/** A text for the user, in both languages. */
export interface Text {
	en: string
	fr: string
}

export type Language = keyof Text

/** The exit codes. A program started by a command (an agent, the SDK) gives its own, passed on as it is. */
export const EXIT = {
	ok: 0,
	/** It was tried, and it failed or was refused. */
	failed: 1,
	/** The command is not written as it should be. Nothing was done. */
	usage: 2,
	/** Nothing was done: the user must say yes first. */
	confirm: 3,
	/** Something is needed first: a key, an agent, the SDK, another system. */
	missing: 4
} as const

/** Ends a command. The key is never in its texts. */
export class CliError extends Error {
	constructor(
		readonly exit: number,
		/** Stable, for scripts, such as `agent.not_installed`. */
		readonly code: string,
		readonly text: Text,
		readonly fix?: Text
	) {
		super(text.en)
	}
}

export interface Cli {
	env: NodeJS.ProcessEnv
	/** Complete path of the program that an agent starts with Node.js, without argument. */
	server: string
	language: Language
	/** `--json` was asked: the standard output gets one JSON value and nothing else. */
	json: boolean
	/** Somebody can answer a question. */
	interactive: boolean
	/** Picks the text of the language. */
	t(text: Text): string
	/** The answer of the command: `value` with `--json`, otherwise `text`. Once per command. */
	answer(value: Record<string, unknown>, text: string): void
	/** A line to follow the work, on the standard error. */
	note(text: string): void
	/** Asks for a yes. Always false when nobody can answer. */
	confirm(question: Text): Promise<boolean>
	manifest(): Manifest
	/** From the environment only. Throws a `SettingsError`, which `main` words. */
	settings(): Settings
	/** Made at the first call, closed by `main` at the end of the command. */
	program(): Promise<Program>
}

export interface Command {
	name: string
	/** After `gripforge`, such as `connect <claude|codex> [--yes]`. */
	usage: string
	/** One line, for the list of the commands. */
	summary: Text
	/** The rest of `gripforge help <name>`. */
	help: Text
	/**
	 * Every argument is passed on as it is, `--json`, `--help` and `--` included: only `gripforge help <name>` then gives
	 * the help. Otherwise `main` handles `--json` and `--help`, and takes them out. A function decides from the arguments.
	 */
	raw?: boolean | ((args: string[]) => boolean)
	/** @returns the exit code */
	run(args: string[], cli: Cli): Promise<number>
}
