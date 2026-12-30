// Guard of the documentation: one README.md per folder, in both languages, the entry documents exist, links lead somewhere.
import { posix } from 'node:path'
import { isMain, report } from './lib/report.mjs'
import { readTree, rootFromArgs } from './lib/tree.mjs'

/** @typedef {import('./lib/report.mjs').Finding} Finding */

// GitHub would show .github/README.md on the repository page, in place of the root one.
const WITHOUT_README = ['.github']
const ENTRY_DOCUMENTS = [
	'README.md',
	'README.fr.md',
	'AGENTS.md',
	'CONTRIBUTING.md',
	'CONTRIBUTING.fr.md',
	'CHANGELOG.md'
]
// Written by "npm run gen", one folder per language.
const ONE_LANGUAGE = /^docs\/(?:reference|guides)\/(?:en|fr)$/
// Written by "npm run gen" for a program that reads every file of the folder: a skill, the entry of the plugin.
const GENERATED_ALONE = /^plugin\/(?:\.claude-plugin|skills\/[^/]+)$/
const FRENCH_PART = /^(?:\*\*Français\.\*\*|## Français$)/m
const LINKED_FROM_README = ['AGENTS.md', 'CONTRIBUTING.md']

function foldersOf(paths) {
	const folders = new Set()
	for (const path of paths) {
		for (let dir = posix.dirname(path); dir !== '.'; dir = posix.dirname(dir)) folders.add(dir)
	}
	return folders
}

function linksOf(text) {
	const prose = text.replace(/^(`{3,}|~{3,})[^]*?^\1/gm, '').replace(/`[^`\n]*`/g, '')
	return [...prose.matchAll(/\]\(\s*<?([^)\s>]+)/g)]
		.map(([, target]) => target)
		.filter((target) => !/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(target))
}

/**
 * @param {import('./lib/tree.mjs').RepoFile[]} files
 * @returns {Finding[]}
 */
export function checkReadme(files) {
	/** @type {Finding[]} */
	const findings = []
	const texts = new Map(files.map(({ path, text }) => [path, text ?? '']))
	const folders = foldersOf(texts.keys())

	for (const folder of folders) {
		if (WITHOUT_README.includes(folder) || GENERATED_ALONE.test(folder)) continue
		const readme = `${folder}/README.md`
		if (!/^# \S/.test(texts.get(readme) ?? ''))
			findings.push({
				file: readme,
				rule: 'readme',
				message: 'missing, or does not start with a title'
			})
		else if (
			!ONE_LANGUAGE.test(folder) &&
			!FRENCH_PART.test(texts.get(readme)) &&
			!texts.has(`${folder}/README.fr.md`)
		)
			findings.push({
				file: readme,
				rule: 'french',
				message:
					'needs a part "**Français.** …" or "## Français", or a README.fr.md next to it'
			})
	}
	for (const path of ENTRY_DOCUMENTS) {
		if (!texts.get(path)?.trim())
			findings.push({ file: path, rule: 'entry-document', message: 'missing or empty' })
	}
	if (texts.get('CLAUDE.md')?.trim().split('\n').length !== 1)
		findings.push({
			file: 'CLAUDE.md',
			rule: 'entry-document',
			message: 'must be one line that points to AGENTS.md'
		})
	for (const [from, targets] of [
		['README.md', LINKED_FROM_README],
		['README.fr.md', LINKED_FROM_README],
		['CLAUDE.md', ['AGENTS.md']]
	]) {
		const links = linksOf(texts.get(from) ?? '')
		for (const target of targets) {
			if (!links.includes(target))
				findings.push({ file: from, rule: 'link', message: `must link to ${target}` })
		}
	}
	for (const [path, text] of texts) {
		if (!path.endsWith('.md')) continue
		for (const link of linksOf(text)) {
			const target = posix
				.join(posix.dirname(path), decodeURI(link.split('#', 1)[0]))
				.replace(/\/$/, '')
			if (target !== '.' && !texts.has(target) && !folders.has(target))
				findings.push({ file: path, rule: 'link', message: `broken link: ${link}` })
		}
	}
	return findings
}

if (isMain(import.meta)) report('check-readme', checkReadme(readTree(rootFromArgs())))
