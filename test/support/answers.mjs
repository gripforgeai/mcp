// The answers of the tools, held against the whole form that the contract gives them. A client only holds them
// against the list it received, which describes a job and the warnings in a short form.
import { createValidator, problemsOf } from '@gripforgeai/mcp-contract'

/**
 * @param {import('@gripforgeai/mcp-contract').Manifest} manifest
 * @returns {(name: string, output: unknown, what?: string) => void} throws when it is not an answer of this tool
 */
export function answerChecker({ tools, shapes = {} }) {
	const validator = createValidator()
	const open = openFields(validator, shapes)
	const validators = new Map()
	return (name, output, what = 'answer') => {
		const tool = tools.find((candidate) => candidate.name === name)
		if (!tool) throw new Error(`${name} is not in the manifest`)
		if (!validators.has(name)) validators.set(name, validator.compile(tool.output))
		const problems = problemsOf(validators.get(name), output)
		if (problems.length > 0) throw new Error(`${name}, ${what}: ${problems.join('; ')}`)
		for (const [field, accepts] of Object.entries(open[name] ?? {}))
			if (field in Object(output) && !accepts(output[field]))
				throw new Error(`${name}, ${what}: /${field} has not a shape of server.schema.json`)
	}
}

/** The hosted server of a game: open objects in the tools, so that tools/list stays short, whole in the shapes. */
function openFields(validator, shapes) {
	if (!shapes['server/state']) return {}
	const one = (...names) => {
		const accepted = names.map((name) => validator.compile(shapes[`server/${name}`]))
		return (value) => accepted.some((accepts) => accepts(value))
	}
	return {
		game_list: { server: one('state', 'machines', 'usage', 'logs', 'backups', 'download') },
		game_save: { server: one('state'), estimate: one('estimate') }
	}
}
