// Guard of the contract: every rule on contract/. The rules live in packages/contract, which must be
// built first. contract-awaited.json lists the tools that the instructions name before they are stable.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { checkContract, readContractFiles } from '@gripforgeai/mcp-contract'
import { checkCopy } from './copy-studio-urls.mjs'
import { isMain, report } from './lib/report.mjs'
import { rootFromArgs } from './lib/tree.mjs'

/** @returns {import('./lib/report.mjs').Finding[]} */
export function checkContractOf(root) {
	const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'))
	const findings = checkContract(readContractFiles(join(root, 'contract')), {
		version: read('packages/mcp/package.json').version,
		awaited: read('tools/contract-awaited.json')
	}).map((finding) => ({ ...finding, file: `contract/${finding.file}` }))
	return [...findings, ...checkCopy(root)]
}

if (isMain(import.meta)) report('check-contract', checkContractOf(rootFromArgs()))
