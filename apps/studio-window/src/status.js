// Run in the page, out of reach of its own scripts: what did the server answer?
;(() => performance.getEntriesByType('navigation')[0]?.responseStatus || null)()
