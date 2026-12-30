// Every text of the page, and the texts of the third-party tool that the explorer replaces, in English and in French.
// Nothing here explains a tool: its documentation page does.

/** @typedef {'en' | 'fr'} Lang */

export const TEXTS = {
	en: {
		title: 'GripForge MCP explorer',
		lead: 'See what the GripForge MCP server gives to an agent: its tools as the server lists them, their forms, and the studio it opens. Each tool links to its documentation page.',
		server: 'MCP server',
		key: 'API key',
		keyHelp:
			'The key stays in this page, in memory. It is sent to the server above and nowhere else, it is never written in an address, and it is forgotten when you close or reload the page.',
		connect: 'Connect',
		forget: 'Forget the key',
		idle: 'Not connected.',
		connecting: 'Connecting…',
		listed: '{n} tools read from the server.',
		refusedKey: 'The server refused this key.',
		failed: 'The server did not answer as expected (HTTP {status}).',
		left: 'The closed frame tried to leave its page: it was closed and the key forgotten.',
		frameTitle: 'Tools of the MCP server',
		opened: 'A studio is ready',
		openedBy: 'Address given by the server for {tool}.',
		openStudio: 'Open the studio',
		expires: 'Valid until {time}.',
		reread: 'Read the asset again',
		rereadStarted: 'The asset is being read again: the answer shows below.',
		rereadWaiting: 'The asset will be read again below in a moment.',
		rereadQueued: 'The asset will be read again below when the call under way ends.',
		rereadMissed:
			'The asset was not read again: the tool that reads it is not ready below. Wait for the list of tools, or connect again.',
		noAnswer:
			'The server did not answer within {seconds} seconds: this page stopped waiting. It may still have done what was asked: check before you try again.',
		linkRefused: 'The server gave an address that this page does not open.',
		links: 'Addresses of the last answer',
		linksHelp:
			'The tool below reads a handle such as link:1 in place of each address. This page keeps the address, and shows it when it leads to GripForge.',
		docOf: 'Documentation of {tool}',
		notPlayed:
			'The explorer does not run this tool: it only reads, and opens studios. Ask your agent to run it.',
		notRelayed: 'The explorer does not pass this request on.',
		documentation: 'Documentation',
		agentOnly: 'Run by your agent, not here.',
		third: 'The list and the forms are drawn by mcp-inspector-web (MIT licence), in a closed frame.',
		licences: 'Licences'
	},
	fr: {
		title: 'Explorateur du MCP GripForge',
		lead: "Voir ce que le serveur MCP de GripForge donne à un agent : ses outils tels que le serveur les liste, leurs formulaires, et le studio qu'il ouvre. Chaque outil renvoie à sa page de documentation.",
		server: 'Serveur MCP',
		key: 'Clé API',
		keyHelp:
			"La clé reste dans cette page, en mémoire. Elle part vers le serveur ci-dessus et nulle part ailleurs, elle n'est jamais écrite dans une adresse, et elle est oubliée quand tu fermes ou recharges la page.",
		connect: 'Connecter',
		forget: 'Oublier la clé',
		idle: 'Non connecté.',
		connecting: 'Connexion…',
		listed: '{n} outils lus sur le serveur.',
		refusedKey: 'Le serveur a refusé cette clé.',
		failed: "Le serveur n'a pas répondu comme attendu (HTTP {status}).",
		left: 'Le cadre fermé a tenté de quitter sa page : il a été fermé et la clé oubliée.',
		frameTitle: 'Outils du serveur MCP',
		opened: 'Un studio est prêt',
		openedBy: 'Adresse donnée par le serveur pour {tool}.',
		openStudio: 'Ouvrir le studio',
		expires: "Valable jusqu'à {time}.",
		reread: "Relire l'asset",
		rereadStarted: "Relecture de l'asset lancée : la réponse s'affiche ci-dessous.",
		rereadWaiting: "L'asset va être relu ci-dessous dans un instant.",
		rereadQueued: "L'asset sera relu ci-dessous à la fin de l'appel en cours.",
		rereadMissed:
			"L'asset n'a pas été relu : l'outil qui le lit n'est pas prêt ci-dessous. Attends la liste des outils, ou reconnecte.",
		noAnswer:
			"Le serveur n'a pas répondu en {seconds} secondes : cette page a cessé d'attendre. Il a peut-être quand même fait ce qui était demandé : vérifie avant de recommencer.",
		linkRefused: "Le serveur a donné une adresse que cette page n'ouvre pas.",
		links: 'Adresses de la dernière réponse',
		linksHelp:
			"L'outil ci-dessous lit une poignée comme link:1 à la place de chaque adresse. Cette page garde l'adresse, et la montre quand elle mène chez GripForge.",
		docOf: 'Documentation de {tool}',
		notPlayed:
			"L'explorateur ne lance pas cet outil : il lit, et il ouvre des studios. Demande à ton agent de le lancer.",
		notRelayed: "L'explorateur ne transmet pas cette demande.",
		documentation: 'Documentation',
		agentOnly: 'Lancé par ton agent, pas ici.',
		third: 'La liste et les formulaires sont dessinés par mcp-inspector-web (licence MIT), dans un cadre fermé.',
		licences: 'Licences'
	}
}

/**
 * Texts of the third-party tool said in French. Its other texts stay in English: it has no French, and the explorer
 * replaces only what its reduced screen shows.
 */
export const TOOL_UI_FR = {
	ours: 'Serveur',
	about: 'À propos',
	pick: 'Choisir…',
	required: 'obligatoire',
	requiredNote: 'indique un champ obligatoire.',
	missing: 'Ce champ est obligatoire.',
	badNum: 'Saisis un nombre.',
	badBool: 'Saisis true ou false.',
	examples: 'Exemples',
	moreParams: 'Autres paramètres ({v})',
	more: 'Cliquer pour lire toute la description',
	asking: 'Demande en cours…',
	structured: 'Contenu structuré',
	structuredLines: '{n} lignes',
	connecting: 'Connexion…',
	empty: 'Rien ici.',
	badJson: "Un des champs n'est pas du JSON valide.",
	fail: 'La demande a échoué. Réessaie plus tard.',
	failTimeout: "Rien n'est venu du serveur pendant {v} secondes : la demande a été arrêtée.",
	failRestarted: 'Non envoyé : la connexion a été relancée entre-temps. Appuie de nouveau.',
	failCors: "Le serveur n'a pas pu être joint par la page. Vérifie la clé, puis reconnecte.",
	failAuth: 'Le serveur demande une clé valide. Saisis-la dans la page, au-dessus de ce cadre.',
	runSure: 'Peut modifier ou supprimer des données. Appuie encore pour lancer',
	close: 'Fermer',
	tabTools: 'Outils',
	tabPrompts: 'Prompts',
	tabResources: 'Ressources',
	tabDebug: 'Débogage',
	btnRun: 'Lancer',
	btnGet: 'Obtenir',
	btnRead: 'Lire',
	btnCancel: 'Annuler',
	btnReconnect: 'Reconnecter',
	btnPing: 'Ping',
	btnOpen: 'Ouvrir',
	btnSend: 'Envoyer',
	statusConnected: 'Connecté',
	statusFailed: 'Échec',
	statusIdle: 'Non connecté',
	cancelled: 'Annulé',
	pingMs: 'Ping {v} ms',
	pingFailed: 'Ping échoué',
	instructions: 'Consignes',
	copy: 'Copier',
	copied: 'Copié'
}

/** In English, only the texts that would send the user to a field the frame does not have. */
export const TOOL_UI_EN = {
	ours: 'Server',
	failCors: 'The page could not reach the server. Check the key, then connect again.',
	failAuth: 'The server asks for a valid key. Put it in the page, above this frame.'
}

/**
 * @param {string} text with `{name}` places
 * @param {Record<string, string | number>} values
 */
export const fill = (text, values) =>
	text.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''))

/**
 * The language of the page: `?lang=fr` or `?lang=en`, then the one of the browser. English otherwise.
 *
 * @param {string} search
 * @param {readonly string[]} preferred
 * @returns {Lang}
 */
export function langOf(search, preferred) {
	const asked = new URLSearchParams(search).get('lang')
	if (asked === 'fr' || asked === 'en') return asked
	return preferred.some((language) => /^fr\b/i.test(language)) ? 'fr' : 'en'
}
