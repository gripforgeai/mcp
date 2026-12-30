import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { checkWhole, type ContractState } from './contract-rules.js'
import { parseContract, type ContractFiles } from './parse.js'
import type { Contract, Finding } from './types.js'

export class ContractError extends Error {
	override name = 'ContractError'
	constructor(readonly findings: Finding[]) {
		super(
			['The contract is not valid:']
				.concat(findings.map(({ file, rule, message }) => `${file} [${rule}] ${message}`))
				.join('\n')
		)
	}
}

/** Every file of the folder of the contract, by path relative to it. */
export function readContractFiles(folder: string): ContractFiles {
	return new Map(
		readdirSync(folder, { recursive: true, withFileTypes: true })
			.filter((entry) => !entry.isDirectory())
			.map((entry) => join(entry.parentPath, entry.name))
			.sort()
			.map((path) => [
				relative(folder, path).split(sep).join('/'),
				readFileSync(path, 'utf8')
			])
	)
}

/**
 * Loads the contract from its folder. No code is run to read it.
 * @throws {ContractError} when a declaration breaks a rule
 */
export function loadContract(folder: string): Contract {
	const { contract, findings } = parseContract(readContractFiles(folder))
	if (!contract) throw new ContractError(findings)
	return contract
}

/** Every rule of the contract, those of the repository included. Empty when all is well. */
export function checkContract(files: ContractFiles, state: ContractState): Finding[] {
	const { contract, findings } = parseContract(files)
	return contract ? checkWhole(contract, state) : findings
}
