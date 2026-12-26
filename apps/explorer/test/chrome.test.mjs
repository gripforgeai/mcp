// The browser of the trial is always stopped, whatever happens to the trial. Played with a program that stands for a
// browser that never answers: no browser is needed here.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { startChrome } from './trial/chrome.mjs'
import { temporaryFolder } from './temporary.mjs'

const driver = pathToFileURL(join(import.meta.dirname, 'trial/chrome.mjs')).href

/** A folder with a program that writes down its process and then waits for ever, as a browser that hangs. */
function hanging(t) {
	const folder = temporaryFolder('gfx-hang-')
	const program = join(folder, 'browser.mjs')
	const mark = join(folder, 'pid')
	writeFileSync(
		program,
		`import { writeFileSync } from 'node:fs'\nwriteFileSync(${JSON.stringify(mark)}, String(process.pid))\nsetInterval(() => {}, 1000)\n`
	)
	const pid = async () => {
		for (let i = 0; i < 100 && !existsSync(mark); i++) await wait(50)
		return Number(readFileSync(mark, 'utf8'))
	}
	t.after(async () => {
		// Whatever the test found, nothing of it stays behind.
		if (existsSync(mark)) {
			try {
				process.kill(Number(readFileSync(mark, 'utf8')), 'SIGKILL')
			} catch {
				// Already stopped: what the test wants.
			}
		}
		rmSync(folder, { recursive: true, force: true })
	})
	return { args: [program], pid }
}

const alive = (pid) => {
	try {
		process.kill(pid, 0)
		return true
	} catch {
		return false
	}
}
const stopped = async (pid) => {
	for (let i = 0; i < 60 && alive(pid); i++) await wait(50)
	return !alive(pid)
}

test('a browser that never answers is stopped when its time is out', async (t) => {
	const { args, pid } = hanging(t)
	const started = Date.now()
	const failed = assert.rejects(
		startChrome(process.execPath, { args, startTimeout: 1500 }),
		/did not listen in time/
	)
	const browser = await pid()
	assert.ok(alive(browser))
	await failed
	assert.ok(Date.now() - started < 10_000)
	assert.ok(await stopped(browser), 'the browser is still running')
})

// Its profile goes with it.
for (const [how, end] of [
	['ends', 'process.exit(3)'],
	['is stopped from outside', `process.kill(process.pid, 'SIGTERM')`],
	['fails', `throw new Error('the trial failed')`]
])
	test(`a trial that ${how} leaves no browser behind`, async (t) => {
		const { args, pid } = hanging(t)
		// The trial writes the profile of its browser in a folder of its own, to see what it leaves there.
		const profiles = temporaryFolder('gfx-profiles-')
		t.after(() => rmSync(profiles, { recursive: true, force: true }))
		const trial = spawn(
			process.execPath,
			[
				'--input-type=module',
				'-e',
				`import { startChrome } from ${JSON.stringify(driver)}
				startChrome(process.execPath, { args: ${JSON.stringify(args)}, startTimeout: 60_000 })
				process.stdin.once('data', () => { ${end} })`
			],
			{ stdio: ['pipe', 'ignore', 'ignore'], env: { ...process.env, TMPDIR: profiles } }
		)
		t.after(() => trial.kill('SIGKILL'))
		const browser = await pid()
		assert.ok(alive(browser))
		trial.stdin.write('now')
		await new Promise((resolve) => trial.once('exit', resolve))
		assert.ok(await stopped(browser), 'the browser is still running')
		assert.deepEqual(readdirSync(profiles), [], 'the profile of the browser stayed')
	})
