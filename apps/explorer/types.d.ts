// What build.mjs writes next to the scripts of the page.
declare module '*/data.js' {
	const data: {
		version: string
		server: string
		docs: string
		studioOrigins: string[]
		colors: Record<string, string>
		addressParams: string[]
		reread: string | null
		timeout: number
		tools: import('./src/host/policy.js').ToolSheets
	}
	export default data
}
