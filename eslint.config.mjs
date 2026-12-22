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
	}
)
