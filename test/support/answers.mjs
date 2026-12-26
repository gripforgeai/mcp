// The answers of the tools, held against the whole form that the contract gives them. A client only holds them
// against the list it received, which describes a job and the warnings in a short form.
import { createValidator, problemsOf } from '@gripforgeai/mcp-contract'

/**
 * @param {import('@gripforgeai/mcp-contract').Manifest} manifest
 * @returns {(name: string, output: unknown, what?: string) => void} throws when it is not an answer of this tool
 */
export function answerChecker({ tools }) {
	const validator = createValidator()
	const validators = new Map()
	return (name, output, what = 'answer') => {
		const tool = tools.find((candidate) => candidate.name === name)
		if (!tool) throw new Error(`${name} is not in the manifest`)
		if (!validators.has(name)) validators.set(name, validator.compile(tool.output))
		const problems = problemsOf(validators.get(name), output)
		if (problems.length > 0) throw new Error(`${name}, ${what}: ${problems.join('; ')}`)
	}
}
