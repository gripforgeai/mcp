// Builds the static application in dist/ (or --out). It needs this folder installed and the contract of the repository,
// and nothing else: no bundler, no network.
//
//   index.html    the page: key, relay, links, and the addresses the frame only reads a handle of. Its policy names the only server it may reach.
//   host/         its scripts and its sheet, as they are in src/host, and data.js, written here from the contract.
//   frame.html    the closed frame, in one file: the bridge and the colours, and the third-party tool as a text the
//                 bridge turns into a script once it has checked where it runs. Each script is named by its hash.
//   licences/     the licence of the third-party tool and the ones of what it bundles.
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { ITEMS } from './src/host/clean.js'
import { playOf } from './src/host/policy.js'
import { ASSET } from './src/host/studio.js'

const here = import.meta.dirname
const read = (path) => readFileSync(path, 'utf8')
const sha = (algorithm, text) => createHash(algorithm).update(text).digest('base64')

/** The repository this folder is in: the first folder above that holds the generated contract. */
export function repositoryRoot() {
	for (let folder = here; ; folder = dirname(folder)) {
		if (existsSync(join(folder, 'generated/manifest.json'))) return folder
		if (dirname(folder) === folder)
			throw new Error('The contract of the repository was not found')
	}
}

/** Values of the examples of the contract that stand for test data: the form gets an empty field instead. */
const blankPlaceholders = (value) =>
	typeof value === 'string'
		? /^\$(?:fixture\.|any$)/.test(value)
			? ''
			: value
		: Array.isArray(value)
			? value.map(blankPlaceholders)
			: value && typeof value === 'object'
				? Object.fromEntries(
						Object.entries(value).map(([key, item]) => [key, blankPlaceholders(item)])
					)
				: value

/**
 * The sheet of each hosted tool of the contract: whether the explorer plays it, its examples, and where its result
 * holds an address. Its texts and its schema are not copied: the frame reads them on the server.
 *
 * @param {{ tools: any[], shapes?: Record<string, any> }} manifest
 * @param {import('./src/host/policy.js').NotPlayed} [notPlayed] what the settings leave to the agent
 */
export function sheetsOf(manifest, notPlayed = settingsOf().notPlayed) {
	return Object.fromEntries(
		manifest.tools
			.filter((tool) => tool.runs === 'hosted')
			.map((tool) => [
				tool.name,
				{
					play: playOf(tool, notPlayed),
					// A tool that fails answers with the error of the contract, which may give a page too.
					// The server of a game is an open object in the result: its shape says where the link to a backup is.
					addresses: addressMaskOf(
						tool.output,
						manifest.shapes?.['error/errorResult'],
						tool.output?.properties?.server && {
							properties: { server: manifest.shapes?.['server/download'] }
						}
					),
					examples: (tool.examples ?? []).map((example) => ({
						label: example.title,
						args: blankPlaceholders(example.input ?? {})
					}))
				}
			])
	)
}

/**
 * The tool that reads an asset again, once a studio may have saved it: the one the settings name, if the
 * explorer plays it as a tool that only reads and if an asset is enough for it. Otherwise null, and nothing is read again.
 *
 * @param {{ tools: any[] }} manifest
 * @param {{ reread?: string, notPlayed?: import('./src/host/policy.js').NotPlayed }} [settings]
 * @returns {string | null}
 */
export function rereadToolOf(manifest, { reread, notPlayed } = settingsOf()) {
	const tool = manifest.tools.find(({ name }) => name === reread)
	if (!tool || playOf(tool, notPlayed) !== 'read') return null
	const { properties, required = [] } = tool.input
	return properties?.[ASSET]?.type === 'string' && required.every((name) => name === ASSET)
		? tool.name
		: null
}

/** The settings of this folder: explorer.json. */
export const settingsOf = () => JSON.parse(read(join(here, 'explorer.json')))

/**
 * How the contract declares an address in the result of a tool: a text named `url` or `…_url`, or one that has the
 * format of an address (`uri`...).
 */
const isAddress = (name, property) =>
	[property?.type].flat().includes('string') &&
	(/(?:^|_)url$/.test(name) || /^(?:uri|iri|url)/.test(property.format ?? ''))

/**
 * Where these schemas declare an address: by name of property, and by `ITEMS` for the items of a list, through
 * `anyOf`. The frame reads a handle in place of what is there, whatever it holds (src/host/clean.js).
 *
 * @param {...any} schemas
 * @returns {import('./src/host/clean.js').Mask | null} null when they declare none
 */
export function addressMaskOf(...schemas) {
	const open = (schema) =>
		schema && typeof schema === 'object' ? [schema, ...(schema.anyOf ?? []).flatMap(open)] : []
	const branches = schemas.flatMap(open)
	if (!branches.length) return null
	/** @type {Record<string, import('./src/host/clean.js').Mask>} */
	const mask = {}
	const declared = (name) =>
		branches.flatMap(({ properties }) =>
			properties && Object.hasOwn(properties, name) ? [properties[name]] : []
		)
	for (const name of new Set(
		branches.flatMap(({ properties }) => Object.keys(properties ?? {}))
	)) {
		const inner = declared(name).some((property) => isAddress(name, property))
			? true
			: addressMaskOf(...declared(name))
		if (inner) mask[name] = inner
	}
	const items = addressMaskOf(...branches.flatMap(({ items }) => (items ? [items] : [])))
	if (items) mask[ITEMS] = items
	return Object.keys(mask).length ? mask : null
}

/** `'self'` for an address of the page itself, the origin of the server otherwise. */
const sourceOf = (address) =>
	/^[a-z][a-z0-9+.-]*:/i.test(address) ? new URL(address).origin : "'self'"

/**
 * The policy of the page: its own files, one server, one frame of its own. `'self'` cannot name one file: the page
 * adds a second policy when it starts, with the exact address of frame.html (src/host/main.js).
 */
export const hostPolicy = (server) =>
	[
		"default-src 'none'",
		"script-src 'self'",
		"style-src 'self'",
		`connect-src ${sourceOf(server)}`,
		"frame-src 'self'",
		"base-uri 'none'",
		"form-action 'none'",
		"webrtc 'block'"
	].join('; ')

/**
 * The policy of the closed frame: the scripts and sheets written in it, by hash, and nothing from anywhere. No peer
 * connection, and no text turned into HTML or into a script but by the one policy the bridge makes (src/frame/bridge.js).
 */
export const framePolicy = ({ scripts, styles, runtimeStyles = [] }) =>
	[
		"default-src 'none'",
		`script-src ${scripts.map((text) => `'sha256-${sha('sha256', text)}'`).join(' ')}`,
		`style-src ${[...styles.map((text) => `sha256-${sha('sha256', text)}`), ...runtimeStyles].map((hash) => `'${hash}'`).join(' ')}`,
		'img-src data:',
		"connect-src 'none'",
		"frame-src 'none'",
		"worker-src 'none'",
		"base-uri 'none'",
		"form-action 'none'",
		"webrtc 'block'",
		"require-trusted-types-for 'script'",
		'trusted-types gfx'
	].join('; ')

const escapeAttribute = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;')

function frameHtml({ vendorJs, vendorCss, bridge, sheets, overrides, policy }) {
	for (const text of [vendorJs, bridge, sheets])
		if (/<\/script|<!--/i.test(text)) throw new Error('A script cannot be written in the page')
	for (const text of [vendorCss, overrides])
		if (/<\/style/i.test(text)) throw new Error('A sheet cannot be written in the page')
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${escapeAttribute(policy)}">
<meta http-equiv="x-dns-prefetch-control" content="off">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>GripForge MCP explorer, closed frame</title>
<style>${vendorCss}</style>
<style>${overrides}</style>
</head>
<body>
<script type="text/plain" id="gfx-tool">${vendorJs}</script>
<script>${sheets}</script>
<script>${bridge}</script>
</body>
</html>
`
}

const hostHtml = (server) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${escapeAttribute(hostPolicy(server))}">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>GripForge MCP explorer</title>
<link rel="stylesheet" href="host/host.css">
<script type="module" src="host/main.js"></script>
</head>
<body>
<header>
<h1 data-text="title">GripForge MCP explorer</h1>
<p data-text="lead"></p>
<p class="mute"><span data-text="server"></span> <code id="server"></code></p>
<form id="connection" autocomplete="off">
<label><span data-text="key"></span>
<input id="key" name="key" type="password" autocomplete="off" spellcheck="false" required></label>
<button type="submit" data-text="connect"></button>
<button type="button" class="quiet" id="forget" data-text="forget" hidden></button>
</form>
<p class="mute" data-text="keyHelp"></p>
<p id="status" role="status" aria-live="polite"></p>
</header>
<aside id="studio" hidden>
<h2 data-text="opened"></h2>
<p id="studio-by"></p>
<p><a id="studio-link" class="action" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" data-text="openStudio"></a>
<span id="studio-refused" data-text="linkRefused" hidden></span></p>
<p><button type="button" class="quiet" id="studio-reread" data-text="reread" hidden></button></p>
<p class="mute" id="studio-expires"></p>
<ul id="studio-warnings"></ul>
<p><a id="studio-doc" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"></a></p>
</aside>
<aside id="links" hidden>
<h2 data-text="links"></h2>
<p class="mute" data-text="linksHelp"></p>
<ul id="links-list"></ul>
</aside>
<aside id="doc" hidden>
<p><a id="doc-link" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"></a></p>
</aside>
<main id="tools"></main>
<footer>
<span data-text="third"></span>
<a href="licences/mcp-inspector-web.LICENSE.txt" data-text="licences"></a>
</footer>
</body>
</html>
`

/**
 * @param {object} [options]
 * @param {string} [options.out] folder to write, emptied first
 * @param {string} [options.server] address of the MCP server, absolute, or a path of the site that serves the page
 * @param {string} [options.docs] address under which each tool has its documentation page
 * @param {string[]} [options.studioOrigins] origins where an opened studio may be
 * @param {number} [options.timeout] time the server has to answer, in milliseconds, in place of the one of explorer.json
 * @param {import('./src/host/policy.js').NotPlayed} [options.notPlayed] in place of the one of explorer.json
 * @param {{ tools: any[], version: string }} [options.manifest]
 * @param {object} [options.pinned] in place of vendor.json, for its test
 * @returns {{ out: string, server: string, framePolicy: string, hostPolicy: string }}
 */
export function build(options = {}) {
	const settings = settingsOf()
	const out = options.out ?? join(here, 'dist')
	const server = options.server ?? settings.server
	const manifest =
		options.manifest ?? JSON.parse(read(join(repositoryRoot(), 'generated/manifest.json')))
	const pinned = options.pinned ?? JSON.parse(read(join(here, 'vendor.json')))

	// The third-party tool, as its package delivers it. A file that changed stops the build.
	const vendor = {}
	const packageRoot = new URL(
		'../',
		import.meta.resolve(`${pinned.package}/dist/mcp-inspector.js`)
	)
	for (const [name, { file, sha512 }] of Object.entries(pinned.files)) {
		const text = read(fileURLToPath(new URL(file, packageRoot)))
		if (sha('sha512', text) !== sha512)
			throw new Error(
				`${pinned.package}/${file} is not the file that was reviewed (vendor.json)`
			)
		vendor[name] = text
	}
	const bridge = read(join(here, 'src/frame/bridge.js'))
	const sheets = read(join(here, 'src/frame/sheets.js'))
	const overrides = read(join(here, 'src/frame/overrides.css'))
	// The sheets the tool writes by itself while it runs are named by their hash too: vendor.json lists them.
	const policy = framePolicy({
		scripts: [bridge, sheets, vendor.script],
		styles: [vendor.style, overrides],
		runtimeStyles: pinned.runtimeStyles
	})
	const frame = frameHtml({
		vendorJs: vendor.script,
		vendorCss: vendor.style,
		bridge,
		sheets,
		overrides,
		policy
	})

	rmSync(out, { recursive: true, force: true })
	mkdirSync(join(out, 'host'), { recursive: true })
	mkdirSync(join(out, 'licences'))
	for (const file of [
		'main.js',
		'relay.js',
		'policy.js',
		'clean.js',
		'studio.js',
		'texts.js',
		'host.css'
	])
		cpSync(join(here, 'src/host', file), join(out, 'host', file))
	const data = {
		version: manifest.version,
		server,
		docs: options.docs ?? settings.docs,
		studioOrigins: options.studioOrigins ?? settings.studioOrigins,
		colors: settings.colors,
		timeout: options.timeout ?? settings.timeout,
		reread: rereadToolOf(manifest, {
			reread: settings.reread,
			notPlayed: options.notPlayed ?? settings.notPlayed
		}),
		tools: sheetsOf(manifest, options.notPlayed ?? settings.notPlayed)
	}
	writeFileSync(
		join(out, 'host/data.js'),
		`// Written by build.mjs from explorer.json and from the contract.\nexport default ${JSON.stringify(data, null, '\t')}\n`
	)
	writeFileSync(join(out, 'index.html'), hostHtml(server))
	writeFileSync(join(out, 'frame.html'), frame)
	writeFileSync(join(out, 'licences/mcp-inspector-web.LICENSE.txt'), vendor.licence)
	writeFileSync(join(out, 'licences/mcp-inspector-web.THIRD-PARTY-LICENSES.txt'), vendor.bundled)
	return {
		out,
		server,
		hostPolicy: hostPolicy(server),
		framePolicy: policy
	}
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const { values } = parseArgs({
		options: {
			out: { type: 'string' },
			server: { type: 'string' },
			docs: { type: 'string' },
			'studio-origin': { type: 'string', multiple: true }
		}
	})
	const { out, server } = build({
		out: values.out,
		server: values.server,
		docs: values.docs,
		studioOrigins: values['studio-origin']
	})
	console.log(`explorer: written in ${out}, for the server ${server}`)
}
