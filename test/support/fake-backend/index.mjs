// The hosted server, as the contract describes it: it serves the tools of a manifest over HTTP, on the
// loopback, and answers a call with the example that has the same input. It knows nothing else.
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import {
	createValidator,
	problemsByPath,
	problemsOf,
	toolListEntry
} from '@gripforgeai/mcp-contract'
import { toNodeHandler } from '@modelcontextprotocol/node'
import {
	createMcpHandler,
	ProtocolError,
	ProtocolErrorCode,
	Server
} from '@modelcontextprotocol/server'
import { answerChecker } from '#support/answers.mjs'
import { fillPlaceholders, inputOf, matchInput } from './examples.mjs'

/** @typedef {import('@gripforgeai/mcp-contract').Manifest} Manifest */
/** @typedef {{ code: string, [field: string]: unknown }} Failure */

export const readManifest = () =>
	JSON.parse(readFileSync(fileURLToPath(import.meta.resolve('#generated/manifest.json')), 'utf8'))

/**
 * @param {object} [options]
 * @param {Manifest} [options.manifest] the one of the repository by default
 * @param {boolean} [options.planned] also serves the planned tools, which the real server does not
 * @param {Record<string, Failure>} [options.failures] by tool, an error to give instead of its example
 * @param {Record<string, (input: any) => any>} [options.answers] by tool, what gives its result in place of an
 * example, or `{ error }`; the result is checked as an example is
 * @param {Record<string, string[]>} [options.keys] scopes by key; without it, no key is asked for
 * @param {string} [options.given] the test data that the account holds, see `use`
 * @returns {Promise<{ url: string, requests: import('node:http').IncomingHttpHeaders[], use: (given: string) => void, close: () => Promise<void> }>}
 */
export async function startFakeBackend(options = {}) {
	// The same arguments get another answer from another account: a subscriber, an account with a pack.
	const data = { given: options.given }
	const mcp = createMcpHandler(fakeServer(options, data))
	const handle = toNodeHandler(mcp)
	const requests = []
	const http = createServer((request, response) => {
		requests.push(request.headers)
		if (request.url !== '/mcp') return response.writeHead(404).end()
		if (options.keys) {
			const key = keyOf(request.headers)
			const scopes = options.keys[key]
			if (!scopes) return refuse(response, key ? 'auth.invalid' : 'auth.missing')
			request.auth = { token: key, clientId: 'test', scopes }
		}
		return handle(request, response)
	})
	http.listen(0, '127.0.0.1')
	await once(http, 'listening')
	return {
		url: `http://127.0.0.1:${http.address().port}/mcp`,
		requests,
		/** Chooses the test data, as `given` names them in an example, for the calls that follow. */
		use(given) {
			data.given = given
		},
		async close() {
			await mcp.close()
			http.closeAllConnections()
			http.close()
		}
	}
}

const keyOf = (headers) =>
	headers['x-api-key'] ?? /^Bearer (.+)$/.exec(headers.authorization ?? '')?.[1]

/** The key is checked before MCP: the answer is an HTTP error, not a result. */
function refuse(response, code) {
	response.writeHead(401, { 'content-type': 'application/json' })
	response.end(JSON.stringify({ code, message: `Fake backend: ${code}.` }))
}

function fakeServer(
	{ manifest = readManifest(), planned = false, failures = {}, answers = {} },
	data = {}
) {
	const validator = createValidator()
	const served = manifest.tools.filter(
		({ runs, availability }) => runs === 'hosted' && (planned || availability !== 'planned')
	)
	const tools = served.map(toolListEntry)
	const validators = new Map(
		tools.map(({ name, inputSchema }) => [name, validator.compile(inputSchema)])
	)
	const checkAnswer = answerChecker(manifest)
	const checkError = validator.compile(manifest.shapes['error/errorResult'])

	/** An error of the contract is a normal result, marked `isError`. */
	function failure(tool, { code, message, ...fields }) {
		const known = manifest.errors.find((error) => error.code === code)
		if (!known) throw new Error(`Fake backend: ${code} is not in contract/errors.json`)
		const values = { scope: tool.access.scope, ...fields }
		const error = {
			code,
			message: message ?? known.message?.en ?? `Fake backend: ${code}.`,
			how_to_fix: known.how_to_fix.en.replace(/\{(\w+)\}/g, (hole, name) =>
				String(values[name] ?? hole)
			),
			...fields
		}
		const problems = problemsOf(checkError, { error })
		if (problems.length > 0) throw new Error(`Fake backend: ${code}: ${problems.join('; ')}`)
		return {
			isError: true,
			content: [{ type: 'text', text: `${error.message} ${error.how_to_fix}` }],
			structuredContent: { error }
		}
	}

	function result(name, output, what = 'answer') {
		checkAnswer(name, output, what)
		return {
			content: [{ type: 'text', text: JSON.stringify(output) }],
			structuredContent: output
		}
	}

	function call({ name, arguments: input = {} }, scopes) {
		const tool = manifest.tools.find((candidate) => candidate.name === name)
		if (tool?.runs === 'local') return failure(tool, { code: 'tool.local_only' })
		if (!tool || !served.includes(tool))
			throw new ProtocolError(ProtocolErrorCode.InvalidParams, `Unknown tool: ${name}`)

		if (scopes && !scopes.includes(tool.access.scope))
			return failure(tool, { code: 'auth.scope' })
		const problems = problemsOf(validators.get(name), input)
		if (problems.length > 0)
			return failure(tool, { code: 'validation.failed', fields: problemsByPath(problems) })
		if (failures[name]) return failure(tool, failures[name])
		if (answers[name]) {
			const output = answers[name](input)
			return output.error ? failure(tool, output.error) : result(name, output)
		}

		// Two examples may only differ by their test data: the arguments made for one of them choose it, then
		// the data that the account holds.
		const held = ({ given }) => given === data.given
		const same = tool.examples.filter((example) =>
			isDeepStrictEqual(inputOf(tool, example), input)
		)
		const chosen = same.find(held) ?? same[0]
		const others = [...tool.examples.filter(held), ...tool.examples]
		for (const example of chosen ? [chosen] : others) {
			const fixtures = matchInput(example.input, input)
			if (!fixtures) continue
			const output = fillPlaceholders(example.output, tool.output, fixtures)
			return result(name, output, example.id)
		}
		// Not an error of the contract: a test must not take a missing example for an answer.
		throw new Error(`Fake backend: no example of ${name} has these arguments`)
	}

	return ({ authInfo }) => {
		const server = new Server(
			{ name: 'gripforge-fake-backend', version: manifest.version },
			{ capabilities: { tools: {} }, instructions: manifest.instructions }
		)
		server.setRequestHandler('tools/list', () => ({ tools }))
		server.setRequestHandler('tools/call', ({ params }) => call(params, authInfo?.scopes))
		return server
	}
}
