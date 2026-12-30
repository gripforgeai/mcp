// GripForge as `game_sync` sees it: an address that gives a token for one game, and its repository, served by the real
// `git http-backend`. It needs Git, offline: nothing leaves the loopback.
import { execFileSync, spawn } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** A setting of the person who runs the tests must change nothing. */
export const GIT_ENV = {
	...process.env,
	GIT_CONFIG_NOSYSTEM: '1',
	GIT_CONFIG_GLOBAL: join(tmpdir(), 'no-such-gitconfig'),
	GIT_AUTHOR_NAME: 'Test',
	GIT_AUTHOR_EMAIL: 'nobody',
	GIT_COMMITTER_NAME: 'Test',
	GIT_COMMITTER_EMAIL: 'nobody'
}

export const git = (folder, ...args) =>
	execFileSync('git', ['-C', folder, ...args], {
		env: GIT_ENV,
		encoding: 'utf8',
		stdio: 'pipe'
	}).trim()

export function folderFor(t) {
	const folder = mkdtempSync(join(tmpdir(), 'mcp-game-'))
	t.after(() => rmSync(folder, { recursive: true, force: true, maxRetries: 3 }))
	return folder
}

/**
 * @param {import('node:test').TestContext} t
 * @param {object} [options]
 * @param {Record<string, string> | null} [options.files] what the game holds; null: an empty game
 * @param {(asked: object) => object | undefined} [options.answer] replaces the answer to a request of access
 */
export async function startFakeGit(t, { files = { 'project.gripforge': '{}\n' }, answer } = {}) {
	const folder = folderFor(t)
	const game = 'game-1'
	const bare = join(folder, `${game}.git`)
	const work = join(folder, 'work')
	mkdirSync(work)
	git(folder, 'init', '--quiet', '--bare', '--initial-branch=main', bare)
	git(work, 'init', '--quiet', '--initial-branch=main')
	git(work, 'remote', 'add', 'origin', bare)
	/** A commit made on GripForge, by someone else. */
	const commit = (changes, branch = 'main') => {
		for (const [name, content] of Object.entries(changes))
			writeFileSync(join(work, name), content)
		git(work, 'add', '--all')
		git(work, 'commit', '--quiet', '--message', 'On GripForge')
		git(work, 'push', '--quiet', 'origin', `HEAD:refs/heads/${branch}`)
		return git(work, 'rev-parse', 'HEAD')
	}
	if (files) commit(files)

	const given = []
	const asked = []
	const refused = []
	const server = createServer((request, response) => {
		const url = new URL(request.url, 'http://localhost')
		if (url.pathname === `/mcp/games/${game}/git`) return giveAccess(request, response)
		const known = given.find(
			({ token }) =>
				request.headers.authorization ===
				`Basic ${Buffer.from(`gripforge:${token}`).toString('base64')}`
		)
		const writes = `${url.pathname}${url.search}`.includes('git-receive-pack')
		if (!known || (writes && known.access !== 'write')) {
			refused.push(request.url)
			response.writeHead(401, { 'www-authenticate': 'Basic realm="git"' }).end()
			return
		}
		serve(request, response, url)
	})
	async function giveAccess(request, response) {
		let body = ''
		for await (const chunk of request) body += chunk
		const wanted = JSON.parse(body)
		asked.push({ ...wanted, key: request.headers.authorization })
		const token = `gfp_only_for_tests_${given.length + 1}`
		given.push({ token, ...wanted })
		const { status = 200, ...other } = answer?.(wanted) ?? {}
		response.writeHead(status, { 'content-type': 'application/json' }).end(
			JSON.stringify({
				git_url: `${origin}/${game}.git`,
				token,
				expires_at: '2026-12-29T12:30:00Z',
				branch: wanted.branch ?? null,
				...other
			})
		)
	}
	function serve(request, response, url) {
		const backend = spawn('git', ['http-backend'], {
			env: {
				...GIT_ENV,
				GIT_PROJECT_ROOT: folder,
				GIT_HTTP_EXPORT_ALL: '1',
				REMOTE_USER: 'test',
				PATH_INFO: url.pathname,
				QUERY_STRING: url.search.slice(1),
				REQUEST_METHOD: request.method,
				CONTENT_TYPE: request.headers['content-type'] ?? '',
				HTTP_CONTENT_ENCODING: request.headers['content-encoding'] ?? '',
				GIT_PROTOCOL: request.headers['git-protocol'] ?? ''
			},
			stdio: ['pipe', 'pipe', 'ignore']
		})
		request.pipe(backend.stdin)
		const chunks = []
		backend.stdout.on('data', (chunk) => chunks.push(chunk))
		backend.once('close', () => {
			const all = Buffer.concat(chunks)
			const end = all.indexOf('\r\n\r\n')
			const headers = Object.fromEntries(
				all
					.subarray(0, end)
					.toString()
					.split('\r\n')
					.map((line) => line.split(/:\s*/, 2))
			)
			const { Status: status = '200', ...others } = headers
			response.writeHead(Number.parseInt(status, 10), others).end(all.subarray(end + 4))
		})
	}
	await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
	t.after(() => {
		server.closeAllConnections()
		server.close()
	})
	const origin = `http://127.0.0.1:${server.address().port}`
	return {
		game,
		address: new URL(`${origin}/mcp`),
		url: `${origin}/${game}.git`,
		bare,
		commit,
		/** What was asked for, in order. */
		asked,
		/** The tokens given. */
		tokens: () => given.map(({ token }) => token),
		/** Requests of Git without a right token. */
		refused,
		/** Makes GripForge refuse every push, with these words. */
		refusePushes(words) {
			const hook = join(bare, 'hooks', 'pre-receive')
			writeFileSync(hook, `#!/bin/sh\necho '${words}' >&2\nexit 1\n`)
			chmodSync(hook, 0o755)
		}
	}
}

/** What the `git-lfs` below keeps in Git, whatever the file. */
export const POINTER = 'pointer of Git LFS'

/**
 * A `git-lfs` that writes down what it is asked, and what it could reach. Once installed in a clone, it keeps a pointer of
 * a file in Git, and not the file.
 * @param {{ fails?: string, hook?: boolean }} [options] hook: the clone has its own `pre-push`, which `install` leaves
 * @returns {{ path: string, calls: () => { args: string, url: string, header: string }[] }}
 */
export function fakeLfs(t, { fails = '', hook = false } = {}) {
	const folder = folderFor(t)
	const journal = join(folder, 'calls.txt')
	writeFileSync(journal, '')
	const program = join(folder, 'git-lfs')
	writeFileSync(
		program,
		`#!/bin/sh
printf '%s\\t%s\\t%s\\n' "$*" "$(git config lfs.url)" "$(git config --get-regexp 'extraheader$')" >> '${journal.replaceAll('\\', '/')}'
[ "$1" = "${fails}" ] && { echo 'error: storage closed' >&2; exit 2; }
case "$1" in
install)
	git config --local filter.lfs.clean 'git-lfs clean -- %f'
	git config --local filter.lfs.required true
	${hook ? "echo 'Hook already exists: pre-push'; exit 2" : ''}
	;;
clean) cat > /dev/null; printf '%s\\n' '${POINTER}' ;;
esac
exit 0
`
	)
	chmodSync(program, 0o755)
	return {
		folder,
		calls: () =>
			readFileSync(journal, 'utf8')
				.split('\n')
				.filter(Boolean)
				.map((line) => {
					const [args, url, header] = line.split('\t')
					return { args, url, header }
				})
	}
}
