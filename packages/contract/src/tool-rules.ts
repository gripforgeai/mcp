// Rules about one declaration that a JSON Schema cannot express: they look at another file, or
// compare two parts of the declaration. The others are in contract/schema/tool.schema.json.
import { acceptPlaceholders, isObject, withShortForms } from './json-schema.js'
import { PLACEHOLDER, problemsOf, type Validator } from './validator.js'
import type { Contract, JsonSchema, Tool } from './types.js'

/** Longest answer shown in an example, in characters. */
const EXAMPLE_OUTPUT = 20_000

type Add = (rule: string, message: string) => void

export function checkTool(tool: Tool, contract: Contract, validator: Validator, add: Add): void {
	checkName(tool, contract, add)
	checkReferences(tool, contract, add)
	checkExamples(tool, validator, add)
}

function checkName({ name, category: id, annotations, file }: Tool, contract: Contract, add: Add) {
	if (file !== `tools/${id}/${name}.tool.json`)
		add('file', `must be tools/${id}/${name}.tool.json`)
	const [object = '', verbId = ''] = name.split('_')
	const category = contract.categories.find((item) => item.id === id)
	if (!category) add('category', `"${id}" is not in categories.json`)
	else if (!category.objects.includes(object))
		add('name', `"${object}" is not an object of the category "${id}"`)
	const verb = contract.verbs.find((item) => item.id === verbId)
	if (!verb) return add('name', `"${verbId}" is not in verbs.json`)
	if (annotations.readOnlyHint !== verb.readOnlyHint)
		add('annotations', `readOnlyHint must be ${verb.readOnlyHint} for the verb "${verbId}"`)
	// A verb that destroys always says so. A tool may say it beyond its verb, when one of its arguments deletes for
	// good; a tool that only reads never does.
	if (verb.destructiveHint && !annotations.destructiveHint)
		add('annotations', `destructiveHint must be true for the verb "${verbId}"`)
	else if (annotations.destructiveHint && annotations.readOnlyHint)
		add('annotations', 'destructiveHint must be false for a tool that only reads')
}

function checkReferences(tool: Tool, contract: Contract, add: Add) {
	for (const reflected of tool.reflects) {
		const [id, list, file] =
			'page' in reflected
				? [reflected.page, contract.pages, 'studios.json']
				: [reflected.need, contract.needs, 'needs.json']
		if (!list.some((item) => item.id === id)) add('reflects', `"${id}" is not in ${file}`)
	}
	for (const code of tool.errors) {
		if (!contract.errors.some((error) => error.code === code))
			add('errors', `"${code}" is not in errors.json`)
	}
	const find = (name: string) => contract.tools.find((item) => item.name === name)
	for (const name of tool.hides ?? []) {
		if (find(name)?.runs !== 'hosted') add('hides', `"${name}" is not a hosted tool`)
	}
	if (tool.deprecated) {
		const next = find(tool.deprecated.replaced_by)
		if (!next || next.availability !== 'stable' || next.deprecated)
			add('deprecated', `"${tool.deprecated.replaced_by}" is not a stable tool to move to`)
	}
}

function checkExamples(tool: Tool, validator: Validator, add: Add) {
	const validators = {
		input: compile('input', tool.input),
		output: compile('output', tool.output)
	}
	const listed = validators.output && compile('output', withShortForms(tool.output, tool.name))
	const ids = tool.examples.map(({ id }) => id)
	if (new Set(ids).size !== ids.length) add('examples', 'two examples have the same id')
	for (const example of tool.examples) {
		for (const part of ['input', 'output'] as const) {
			const where = `${example.id}, ${part}`
			for (const text of stringsOf(example[part])) {
				// What is sent must be a real value: $any would leave nothing to send.
				if (text.startsWith('$') && (!PLACEHOLDER.test(text) || isAnyIn(part, text)))
					add('examples', `${where}: "${text}" is not a placeholder allowed here`)
			}
			const validate = validators[part]
			if (!validate) continue
			for (const problem of problemsOf(validate, example[part]))
				add('examples', `${where}: ${problem}`)
			// Clients check an answer against the list they received.
			if (part === 'output' && listed && validate(example.output))
				for (const problem of problemsOf(listed, example.output))
					add('short-form', `${where}: the short form refuses a whole answer: ${problem}`)
		}
		if ([...JSON.stringify(example.output)].length > EXAMPLE_OUTPUT)
			add('budget', `${example.id}: the answer is over ${EXAMPLE_OUTPUT} characters`)
	}

	function compile(part: 'input' | 'output', schema: JsonSchema) {
		if (part === 'output' && schema.type !== 'object') {
			add('json-schema', 'output must be of type object')
			return null
		}
		try {
			// First as it will be served, so that a message speaks about the schema of the author.
			validator.compile(schema)
			return validator.compile(acceptPlaceholders(schema))
		} catch (error) {
			add('json-schema', `${part}: ${(error as Error).message}`)
			return null
		}
	}
}

const isAnyIn = (part: string, text: string) => part === 'input' && text === '$any'

function stringsOf(value: unknown): string[] {
	if (typeof value === 'string') return [value]
	if (Array.isArray(value)) return value.flatMap(stringsOf)
	return isObject(value) ? Object.values(value).flatMap(stringsOf) : []
}
