import assert from 'node:assert/strict'
import test from 'node:test'

for (const name of ['mcp-core', 'mcp']) {
	test(`@gripforgeai/${name} builds and can be imported by its name`, async () => {
		const module = await import(`@gripforgeai/${name}`)
		assert.deepEqual(Object.keys(module), [])
	})
}
