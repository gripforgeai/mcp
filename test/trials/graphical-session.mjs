// Asks the real program of the window, then the real system, whether there is a graphical session here. Usage:
// node graphical-session.mjs <session | service, what is expected> <complete path of the program>. Opens nothing.
import { createStudioWindow, hasGraphicalSession, systemFindsSession } from '#mcp/studio/index.js'

const { env, platform } = process
const [expected, program] = process.argv.slice(2)
const window = createStudioWindow({ program, env, allowLocal: false })
const answers = {
	program: await window.findsSession(),
	system: await systemFindsSession(env, platform),
	'studio tools listed, window off': await hasGraphicalSession(env, null),
	'studio tools listed': await hasGraphicalSession(env, window)
}
console.log(platform, expected, JSON.stringify(answers))
const right = Object.values(answers).every((answer) => answer === (expected === 'session'))
console.log(`trial: ${right ? 'as expected' : 'not what is expected'}`)
process.exitCode = right ? 0 : 1
