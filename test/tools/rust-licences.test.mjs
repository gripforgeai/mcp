import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { crateLicences, linkedCrates } from '#tools/lib/rust-licences.mjs'

/**
 * What `cargo metadata` says of a program that uses `used`, which uses `deeper`; `tester` and `builder` are only
 * there to test and to build.
 */
function metadata(t, licences = {}) {
	const root = mkdtempSync(join(tmpdir(), 'gripforge-crates-'))
	t.after(() => rmSync(root, { recursive: true, force: true }))
	const normal = [{ kind: null }]
	const uses = {
		program: [
			['used', normal],
			['tester', [{ kind: 'dev' }]]
		],
		used: [
			['deeper', [{ kind: 'dev' }, ...normal]],
			['builder', [{ kind: 'build' }]]
		],
		deeper: [['used', normal]],
		tester: [],
		builder: []
	}
	const names = Object.keys(uses)
	for (const name of names) {
		mkdirSync(join(root, name))
		for (const [file, text] of Object.entries(licences[name] ?? { LICENSE: `for ${name}` }))
			writeFileSync(join(root, name, file), text)
	}
	return {
		packages: names.map((name) => ({
			id: name,
			name,
			version: '1.0.0',
			license: 'MIT',
			manifest_path: join(root, name, 'Cargo.toml')
		})),
		resolve: {
			root: 'program',
			nodes: names.map((id) => ({
				id,
				deps: uses[id].map(([pkg, dep_kinds]) => ({ pkg, dep_kinds }))
			}))
		}
	}
}

test('only the crates that end up in the program are kept', (t) => {
	assert.deepEqual(
		linkedCrates(metadata(t)).map(({ name }) => name),
		['deeper', 'used']
	)
})

test('every licence of a crate is there, and no source file', (t) => {
	const used = {
		'LICENSE-MIT': 'mit\r\n',
		UNLICENSE: 'none',
		COPYRIGHT: 'people',
		'LICENSE-Apache-2.0_WITH_LLVM-exception': 'apache',
		'license.rs': 'source',
		'README.md': 'readme'
	}
	const line = '='.repeat(80)
	assert.equal(
		crateLicences('program', metadata(t, { used })),
		`program contains code of these packages, each under its own licence.

${line}
deeper 1.0.0 (MIT)
${line}

for deeper

${line}
used 1.0.0 (MIT)
${line}

people

apache

mit

none
`
	)
})

test('a crate without a licence file is refused', (t) => {
	const licences = { deeper: { 'README.md': 'readme' } }
	assert.throws(() => crateLicences('program', metadata(t, licences)), /deeper .*no licence file/)
})
