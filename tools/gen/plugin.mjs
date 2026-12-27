// plugin/: the plugin that installs the local program and one skill per recipe. A skill is a copy of a recipe for
// the clients that load skills: nothing exists in a skill only.
import { docIdOf, GUIDES_DOC_ID } from '@gripforgeai/mcp-contract'
import { guideBody } from './guides.mjs'
import { jsonText } from './json.mjs'
import { TEXTS } from './texts.mjs'

/** Skills are written in one language: the one of the instructions. */
const LANGUAGE = 'en'

/**
 * @param {import('@gripforgeai/mcp-contract').Manifest} manifest
 * @param {Record<string, any>} published package.json of the published package
 * @returns {[path: string, text: string][]}
 */
export function pluginFiles(manifest, { name, version, license, repository }) {
	const context = { language: LANGUAGE, t: TEXTS[LANGUAGE], manifest }
	const { skill } = manifest.guideIndex
	return [
		[
			'plugin/.claude-plugin/plugin.json',
			jsonText({
				name: 'gripforge',
				version,
				description: skill.description,
				homepage: 'https://gripforge.ai',
				repository: repository.url.replace(/^git\+/, '').replace(/\.git$/, ''),
				license
			})
		],
		[
			'plugin/.mcp.json',
			jsonText({
				mcpServers: {
					gripforge: {
						command: 'npx',
						// The version of the skills and of the program are the same one: they are written together.
						args: ['-y', `${name}@${version}`],
						// The key stays in the environment of the user: it is never written in the plugin.
						env: { GRIPFORGE_API_KEY: '${GRIPFORGE_API_KEY}' }
					}
				}
			})
		],
		skillFile(skill, ['# GripForge', ...entryBody(context)]),
		...manifest.guides.map((guide) =>
			skillFile(guide.skill, [
				`# ${guide.title[LANGUAGE]}`,
				...guideBody(guide, context),
				context.t.guides.skillSource(docIdOf(guide.id))
			])
		)
	]
}

/** The skill of entry: what the server says at connection, then where each recipe is. */
function entryBody({ t, manifest }) {
	const { intro, limits } = manifest.guideIndex
	return [
		manifest.instructions,
		`## ${t.guides.all}`,
		intro[LANGUAGE],
		manifest.guides
			.map(
				({ doc_id, title, summary, skill }) =>
					`- ${title[LANGUAGE]} (\`${doc_id}\`, skill \`${skill.name}\`): ${summary[LANGUAGE]}`
			)
			.join('\n'),
		`## ${t.guides.limits}`,
		limits.map((limit) => `- ${limit[LANGUAGE]}`).join('\n'),
		t.guides.skillSource(GUIDES_DOC_ID)
	]
}

/** A double-quoted YAML string is written as JSON writes it. */
function skillFile({ name, description }, blocks) {
	const head = ['---', `name: ${name}`, `description: ${JSON.stringify(description)}`, '---']
	return [`plugin/skills/${name}/SKILL.md`, `${head.join('\n')}\n\n${blocks.join('\n\n')}\n`]
}
