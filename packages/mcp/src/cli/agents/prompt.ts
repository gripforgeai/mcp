import type { Manifest } from '@gripforgeai/mcp-contract'

/**
 * What an agent is told when it is started by `gripforge`: what GripForge is for, the recipe to read first, and when to
 * ask the user. Every sentence comes from the contract.
 */
export function promptOf({ guideIndex, instructions }: Manifest): string {
	// The agreement of the user, and what is never bought. The rest of the rules comes with the tools.
	const rules = instructions.split('\n').filter((line) => /^[12]\. /.test(line))
	// How a game is made on this computer, with the SDK.
	const games = guideIndex.limits
		.filter(({ en }) => en.includes('mcp/guides/game'))
		.map(({ en }) => en)
	return [
		`GripForge: ${guideIndex.skill.description}`,
		guideIndex.intro.en,
		...games,
		...rules
	].join('\n')
}
