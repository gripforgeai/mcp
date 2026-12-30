import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
	{ ignores: ['**/dist/', 'packages/mcp/bin/', '**/node_modules/'] },
	js.configs.recommended,
	...tseslint.configs.recommended,
	{
		languageOptions: { globals: globals.node },
		rules: {
			eqeqeq: 'error',
			'no-var': 'error',
			'prefer-const': 'error'
		}
	},
	// The explorer is written for a browser: its page, and what it puts in the closed frame.
	{ files: ['apps/explorer/src/**/*.js'], languageOptions: { globals: globals.browser } }
)
