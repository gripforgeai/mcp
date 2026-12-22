/** The way every generated JSON file is written. */
export const jsonText = (value) => `${JSON.stringify(value, null, 2)}\n`
