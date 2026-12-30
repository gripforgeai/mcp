// Guard of the public repository: everything here is an allow list. A host, a repository or a file
// that is not listed in public-allow.json is refused, so the guard never has to name what it hides.
import { readFileSync } from 'node:fs'
import { posix } from 'node:path'
import { isMain, report } from './lib/report.mjs'
import { readTree, rootFromArgs } from './lib/tree.mjs'

/** @typedef {import('./lib/report.mjs').Finding} Finding */
/** @typedef {import('./lib/tree.mjs').RepoFile} RepoFile */

/** Brackets only belong to an address around an IPv6 host. */
const URL_PATTERN = /\b([a-z][a-z0-9+.-]*):\/\/((?:\[[\da-f:.]+\]|[^\s"'`<>)\]])[^\s"'`<>)\]]*)/gi
const HOST =
	'(?<![\\w@.-])((?:[a-z0-9-]+\\.)+(?:com|net|org|io|ai|cloud|internal|lan)|(?:[a-z0-9-]+\\.){2,}(?:dev|app|local))(?![\\w-])'
const BARE_HOST = new RegExp(`${HOST}(?!\\.\\w)`, 'gi')
/** In the name of a file, the dots that follow a host are extensions. */
const HOST_IN_NAME = new RegExp(HOST, 'gi')
/** Two labels only, such as `corp.dev`: a host in a document, usually a property in code. */
const SHORT_HOST = /(?<![\w@.-])[a-z0-9-]+\.(?:dev|app)(?![\w-]|\.\w)/gi
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/gi
const IPV4 = /(?<![\w.-])(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?![\w-]|\.\d)/g
const IPV4_IN_NAME = /(?<![\w.-])(?:\d{1,3}\.){3}\d{1,3}(?![\w-])/g
const PRIVATE_IPV6 = /(?<![\w:])(?:f[cd][0-9a-f]{2}|fe80):[0-9a-f:]+/gi
/** `~/.name` is accepted: a settings file in the home folder is the same path for everyone. */
const LOCAL_PATH =
	/(?<![\w.}-])\/(?:home|Users|media|mnt|root|srv|opt|Volumes|tmp)\/[\w.-]+|(?<![\w.}/~-])~\/[\w-]|(?<!\w)[A-Z]:\\{1,2}\w/g
const ORGANISATION = /(?<![\w-])(@?)gripforgeai\/([\w.-]+)/gi
const MENTION = /(?<![\w/.@])@[a-z\d][a-z\d-]*(?![\w/.-])/gi
const PERSON_FIELD = /^(?:authors?|contributors?|maintainers?)$/
const COMMENT = /\/\*[\s\S]*?\*\/|(?<![:'"`\\/])\/\/.*/g
const DOC_TAG =
	/^@(?:deprecated|default|example|generated|internal|link|param|returns?|see|template|throws|ts-[a-z-]+|type|typedef)$/
const ENV_READ =
	/\b(?:env|secrets|vars)(?:\??\.|(?:\?\.)?\[['"`]|::var(?:_os)?\(\s*")([A-Z][A-Z0-9_]*)/g
const ENV_DESTRUCTURED = /\{([^{}]*)\}\s*=\s*(?:\w+\.)*env\b/g
const ENV_NAME = /(?<!\w)[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+(?!\w)/g
const DECLARATION =
	/\b(?:const|let|static|var|enum|class|function)\s+([A-Z][A-Z0-9_]*)|\b(?:import|export)\s+(?:type\s+)?\{([^}]*)\}|^\s*use\s([^;]+);/gm
const PARENT_TWICE = /(?<![\w.])\.\.(?:[\\/]\.\.)+(?:[\\/][^\s"'`)#]*)?(?![\w.])/g
const PARENT_ARGUMENTS = /(['"`])\.\.\1\s*,\s*(['"`])\.\.\2/g
const ADMIN = /admin|development only/gi
const CODE_FILE = /\.(?:[cm]?[jt]sx?|rs)$/

/** What the lock file of Cargo writes for a package of the public registry. */
const CRATES = 'registry+https://github.com/rust-lang/crates.io-index'

const SECRETS = [
	/(?<!\w)gf_[A-Za-z0-9]{20,}/g,
	/(?<!\w)(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}|npm_[A-Za-z0-9]{30,})/g,
	/(?<!\w)(?:AKIA[0-9A-Z]{16}|AIza[\w-]{30,}|sk-[\w-]{20,}|xox[abprs]-[\w-]{10,})/g,
	/(?<!\w)eyJ[\w-]{10,}\.eyJ[\w-]{10,}/g,
	/-----BEGIN [A-Z ]*PRIVATE KEY-----/g,
	/(?:api[_-]?key|token|secret|password)["']?\s*[:=]\s*["'][^"'\s$<{]{16,}["']/gi,
	/\bBearer\s+[\w.~+/=-]{20,}/gi
]
/** Without quotes, the value of an assignment looks like any expression in code: documents and data only. */
const PLAIN_SECRET = /(?:api[_-]?key|token|secret|password)["']?\s*[:=]\s*([\w.~+/=-]{16,})/gi
const SECRET_FILE =
	/(?:^|\/)(?:\.env(?:\..+)?|id_(?:rsa|ed25519|ecdsa)|[^/]+\.(?:pem|p12|pfx|key))$/i

/** Addresses that lead nowhere outside: loopback, unspecified, ranges reserved for documentation. */
const isHarmlessIp = ([a, b, c, d]) =>
	a === 127 ||
	[a, b, c, d].every((part) => part === 0) ||
	(a === 192 && b === 0 && c === 2) ||
	(a === 198 && b === 51 && c === 100) ||
	(a === 203 && b === 0 && c === 113)

/** Replaces what was already judged with spaces, so that positions do not move. */
const blank = (text, pattern) => text.replace(pattern, (match) => ' '.repeat(match.length))

const startsWithPath = (value, prefix) =>
	value === prefix || (value.startsWith(prefix) && /[/.?#,;:]/.test(value[prefix.length]))

function urlIsAllowed(rest, allow) {
	const authority = rest.split(/[\\/?#]/, 1)[0].toLowerCase()
	// What precedes @ is a user name: the real host comes after it.
	if (authority.includes('@')) return false
	const host = authority.replace(/:(?:\d+|\$?\{.*|\$)?$/, '').replace(/[.,;]+$/, '')
	if (host === '[::1]' || allow.hosts.includes(host)) return true
	if (/^\d+(?:\.\d+){3}$/.test(host)) return isHarmlessIp(host.split('.').map(Number))
	// A dot segment would let an allowed prefix lead somewhere else.
	if (/(?:^|\/)\.\.(?:\/|$)/.test(rest)) return false
	return allow.urlPrefixes.some((prefix) => startsWithPath(rest, prefix))
}

/** Two parent steps are fine in data and docs as long as they stay inside the repository. */
function parentPathIsAllowed(path, target) {
	if (!/\.(?:json|md)$/.test(path) || /^\.\.(?:[\\/]\.\.){2}/.test(target)) return false
	return !posix.join(posix.dirname(path), target).startsWith('..')
}

/** Upper case constants that a source file declares or imports: they are not environment variables. */
function declaredNames(text) {
	const names = new Set()
	for (const [, name, list, used] of text.matchAll(DECLARATION)) {
		if (name) names.add(name)
		for (const item of (list ?? used)?.match(/[A-Z][A-Z0-9_]*/g) ?? []) names.add(item)
	}
	return names
}

const isQuoted = (text, index, length) =>
	/['"`]/.test(text[index - 1] ?? '') && text[index - 1] === text[index + length]

function hasPerson(value) {
	const people = Array.isArray(value) ? value : [value]
	return people.filter((person) => {
		const name = typeof person === 'string' ? person : person?.name
		return name && name !== 'GripForge'
	}).length
}

function countPeople(value) {
	if (Array.isArray(value)) return value.reduce((sum, item) => sum + countPeople(item), 0)
	if (!value || typeof value !== 'object') return 0
	return Object.entries(value).reduce(
		(sum, [key, item]) => sum + (PERSON_FIELD.test(key) ? hasPerson(item) : countPeople(item)),
		0
	)
}

/** @returns {Finding[]} */
function checkPath({ path, text, link }, allow) {
	const findings = []
	const add = (rule, message) => findings.push({ file: path, rule, message })
	const top = path.split('/', 1)[0]
	if (!allow.topLevel.includes(top))
		add('top-level', 'this root entry is not in the allow list of tools/public-allow.json')
	if (link) add('symlink', 'symbolic links are not allowed')
	if (text === null && !allow.binaries.includes(path))
		add('binary', 'binary file not in the allow list')
	for (const [rule, pattern, isAllowed] of [
		['email', EMAIL],
		['host', HOST_IN_NAME, ([name]) => allow.hosts.includes(name.toLowerCase())],
		['ip', IPV4_IN_NAME],
		['repository', ORGANISATION],
		['environment', ENV_NAME, ([name]) => allow.environment.includes(name)]
	]) {
		const source = rule === 'host' ? blank(path, EMAIL) : path
		if ([...source.matchAll(pattern)].some((match) => !isAllowed?.(match)))
			add(rule, 'the name of the file is public too')
	}
	if (SECRET_FILE.test(path)) add('secret', 'this kind of file holds secrets')
	if (/\.generated\.[^/]+$/.test(path))
		add('generated', 'generated copies are not allowed: generated files live in generated/')
	if (
		text &&
		text.split('\n', 3).some((line) => /^\W*@generated\b/.test(line)) &&
		!/^(?:generated|docs\/reference)\//.test(path)
	)
		add('generated', 'a generated file lives in generated/ or docs/reference/')
	return findings
}

/** The lock file is data written by npm: only where packages come from matters. */
function checkLock({ path, text }) {
	const packages = Object.entries(JSON.parse(text).packages ?? {})
	return packages
		.filter(
			([, entry]) =>
				entry.resolved &&
				!entry.link &&
				!entry.resolved.startsWith('https://registry.npmjs.org/')
		)
		.map(() => ({
			file: path,
			rule: 'host',
			message: 'a dependency does not come from the public npm registry'
		}))
}

/** Same thing for the lock file of Cargo. */
function checkCargoLock({ path, text }) {
	return [...text.matchAll(/^source = "(.*)"$/gm)]
		.filter(([, source]) => source !== CRATES)
		.map(() => ({
			file: path,
			rule: 'host',
			message: 'a dependency does not come from the public registry of Rust'
		}))
}

/** @returns {Finding[]} */
function checkText({ path, text }, allow) {
	/** @type {Finding[]} */
	const findings = []
	const isCode = CODE_FILE.test(path)
	const scan = (source, pattern, rule, message, isAllowed = () => false) => {
		for (const match of source.matchAll(pattern)) {
			if (isAllowed(match)) continue
			const line = source.slice(0, match.index).split('\n').length
			findings.push({ file: path, line, rule, message })
		}
	}

	for (const pattern of SECRETS) scan(text, pattern, 'secret', 'looks like a secret')
	if (!isCode)
		scan(text, PLAIN_SECRET, 'secret', 'looks like a secret', ([, value]) =>
			allow.environment.includes(value)
		)
	scan(text, URL_PATTERN, 'host', 'address not in the allow list', ([, , rest]) =>
		urlIsAllowed(rest, allow)
	)
	const withoutUrls = blank(text, URL_PATTERN)
	scan(withoutUrls, EMAIL, 'email', 'e-mail address')
	for (const pattern of isCode ? [BARE_HOST] : [BARE_HOST, SHORT_HOST])
		scan(
			blank(withoutUrls, EMAIL),
			pattern,
			'host',
			'host name not in the allow list',
			({ 0: name, index }) => {
				const rest = withoutUrls.slice(index).split(/[\s"'`<>)\]]/, 1)[0]
				return allow.hosts.includes(name.toLowerCase()) || urlIsAllowed(rest, allow)
			}
		)
	scan(text, IPV4, 'ip', 'IP address', ([, ...parts]) => {
		const numbers = parts.map(Number)
		return numbers.some((part) => part > 255) || isHarmlessIp(numbers)
	})
	scan(text, PRIVATE_IPV6, 'ip', 'private IP address')
	scan(withoutUrls, LOCAL_PATH, 'local-path', 'absolute path of a machine')
	scan(
		text,
		ORGANISATION,
		'repository',
		'repository or package not in the allow list',
		(match) => {
			const name = match[2].replace(/\.+$/, '').replace(/\.git$/, '')
			return (match[1] ? allow.packages : allow.repositories).includes(name)
		}
	)
	scan(text, ENV_READ, 'environment', 'environment variable not in the allow list', ([, name]) =>
		allow.environment.includes(name)
	)
	const declared = isCode ? declaredNames(text) : new Set()
	scan(
		blank(text, ENV_READ),
		ENV_NAME,
		'environment',
		'upper case name not in the allow list: is it an environment variable?',
		({ 0: name, index }) =>
			allow.environment.includes(name) ||
			(declared.has(name) && !isQuoted(text, index, name.length))
	)
	scan(
		text,
		ENV_DESTRUCTURED,
		'environment',
		'environment variable not in the allow list',
		([, list]) =>
			list
				.split(',')
				.map((item) => item.trim().match(/^[A-Z][A-Z0-9]*(?!\w)/)?.[0])
				.every((name) => !name || allow.environment.includes(name))
	)
	scan(text, PARENT_TWICE, 'parent-path', 'path that climbs several folders', ([target]) =>
		parentPathIsAllowed(path, target)
	)
	scan(text, PARENT_ARGUMENTS, 'parent-path', 'path that climbs several folders')
	if (/\.(?:md|ya?ml)$/.test(path)) scan(text, MENTION, 'personal-id', 'mention of an account')
	if (isCode)
		for (const { 0: comment, index } of text.matchAll(COMMENT))
			scan(
				text.slice(0, index).replace(/[^\n]/g, ' ') + comment,
				MENTION,
				'personal-id',
				'mention of an account',
				([mention]) => DOC_TAG.test(mention)
			)
	if (path.startsWith('contract/'))
		scan(text, ADMIN, 'admin', 'the public contract has no administration tool')
	if (path.endsWith('.json')) {
		for (let i = countPeople(JSON.parse(text)); i > 0; i--)
			findings.push({ file: path, rule: 'personal-id', message: 'personal identifier' })
	}
	return findings
}

/** An exception covers an exact number of findings: a new one fails, and so does a stale exception. */
function applyExceptions(findings, exceptions) {
	const remaining = [...findings]
	for (const { file, rule, count, reason } of exceptions) {
		const covered = remaining.filter((item) => item.file === file && item.rule === rule)
		if (covered.length === count && reason) {
			for (const item of covered) remaining.splice(remaining.indexOf(item), 1)
		} else {
			remaining.push({
				file,
				rule: 'exception',
				message: `the exception for "${rule}" expects ${count} finding(s) and a reason, found ${covered.length}`
			})
		}
	}
	return remaining
}

/**
 * @param {RepoFile[]} files
 * @returns {Finding[]}
 */
export function checkPublic(files, allow) {
	const findings = files.flatMap((file) => [
		...checkPath(file, allow),
		...(!file.text
			? []
			: posix.basename(file.path) === 'package-lock.json'
				? checkLock(file)
				: posix.basename(file.path) === 'Cargo.lock'
					? checkCargoLock(file)
					: checkText(file, allow))
	])
	return applyExceptions(findings, allow.exceptions)
}

export const allowList = JSON.parse(
	readFileSync(new URL('public-allow.json', import.meta.url), 'utf8')
)

if (isMain(import.meta)) report('check-public', checkPublic(readTree(rootFromArgs()), allowList))
