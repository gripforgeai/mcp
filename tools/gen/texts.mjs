// The sentences of the generated documentation. What a tool does is never written here: it comes from
// the contract.

export const LANGUAGES = ['en', 'fr']

export const TEXTS = {
	en: {
		reference: 'Tools reference',
		generated: 'Generated from the contract by `npm run gen`: [do not edit](../README.md).',
		otherLanguage: 'Version française',
		version: (version) => `The tools of version ${version} of the contract, by category.`,
		tool: 'Tool',
		use: 'Use',
		state: 'State',
		states: { stable: 'Available', preview: 'Preview', planned: 'Planned' },
		notice: {
			preview:
				'**Preview.** Not open to everyone yet: it works only once it is in your list. It may still change.',
			planned: '**Planned.** This tool is not available yet.'
		},
		deprecated: ({ since, link }) => `**Deprecated** since ${since}. Use ${link}.`,
		since: 'Since version',
		runs: 'Runs',
		runsOn: { hosted: 'On GripForge', local: 'On your machine, in the npm package' },
		scope: 'Scope of the key',
		noScope: 'None: works without a key',
		cost: 'Cost',
		costs: {
			free: 'Free',
			confirmed:
				'Nothing to confirm while the weekly usage of the subscription pays. When credits or an included creation would pay, the cost is announced and nothing starts before `confirm`'
		},
		answer: 'Answer',
		answers: {
			none: 'At once',
			job: 'A job, at once. The work goes on after the answer.',
			confirmed:
				'A job, at once: the work goes on after the answer. Or a cost to confirm: nothing was started.'
		},
		effect: 'Effect',
		effects: { read: 'Reads only', write: 'Writes', destroy: 'Deletes or stops something' },
		repeat: 'Called twice with the same arguments',
		repeats: { true: 'Same effect as once', false: 'Acts twice' },
		hides: 'Replaces, in the npm package',
		relay: 'SDK command it runs',
		mirrors: 'Page of the site',
		needs: 'Need it answers',
		arguments: 'Arguments',
		noArgument: 'None.',
		result: 'Result',
		name: 'Name',
		type: 'Type',
		required: 'Required',
		yes: 'yes',
		no: 'no',
		description: 'Description',
		errors: 'Errors',
		noError: 'None of its own.',
		code: 'Code',
		howToFix: 'What to do',
		settings: {
			pages: 'Settings of each page',
			title: (page) => `${page}: settings`,
			coming: '**Coming.** The site does not serve this page yet. What follows is what it will take.',
			notOpened:
				'**Coming.** No server opens this page yet. What follows is what it will take.',
			comingMark: 'coming',
			studio: 'What `studio_open` can put in place: a tab in `tab`, the rest by name in `settings`. GripForge checks the values and writes the address. A value outside this list gives `validation.failed`. Nothing here saves anything.',
			creation:
				'What `generation_open` can choose in this page. For each generator: what it can start from, then the parameters of `generator_get` that `params` may hold. GripForge writes the address. Nothing starts. A text to write and an image file are never in the address: the user enters them.',
			tabs: 'Tabs',
			tab: 'Tab',
			opens: 'Opens',
			embedded:
				'Alone in its page, without signing in, with a job to follow. In the normal page of the site when a setting is only read there.',
			normal: 'In the normal page of the site: the user is signed in, and no job follows it',
			only: (what) => `only ${what}`,
			onlyFor: { character: 'for a character', texture: 'for a texture, not for a sky' },
			latestOnly: (tabs) =>
				`These tabs only open the latest version: ${tabs}. Another \`version\` gives \`validation.failed\`.`,
			everyTab: 'In every tab',
			noSetting: 'This studio takes no setting.',
			argument: (name, use) => `${name}: ${use}`,
			image: 'the image to start from.',
			settingsOf: 'the asset whose settings are taken again.',
			job: 'a generation already started, shown again. Then give neither `params` nor `asset_id`.',
			refused: 'refused, with `validation.failed`.',
			noParam:
				'No parameter of `generator_get` is listed for this page yet: one that is given comes back in the warning `page.not_filled`.',
			more: 'Also accepted in `params`',
			moreText: 'Choices of the page itself. `generator_get` does not always list them.',
			name: 'Name',
			value: 'Value',
			needs: 'Needs',
			effect: 'What it does',
			prepares: 'Prepares a change, which the user may save.',
			notEmbedded: 'Only in the normal page of the site.',
			notCarried:
				'No page takes it yet: the warning `page.not_filled` names it, and you give the text to the user, who enters it.',
			or: 'or',
			number: 'number',
			from: (min, max) => `from ${min} to ${max}`,
			numbers: (count) => `list of ${count} numbers`,
			names: (max) => `list of texts, ${max} at most`,
			record: 'object: a number by name,',
			object: 'object: ',
			pairs: 'object: a value by name',
			text: 'text',
			freeText: (max) => `free text, ${max} characters at most`
		},
		guides: {
			all: 'Recipes',
			recipe: 'Recipe',
			generated: 'Generated from the contract by `npm run gen`: [do not edit](../README.md).',
			readWith: (id) =>
				`An agent reads this page with \`doc_get\`: its \`doc_id\` is \`${id}\`.`,
			planned: (tools) =>
				`**Planned.** Not available yet: ${tools}. A step that calls one of them can only be done once the tool is in your list.`,
			plannedNamed: (tools) =>
				`Not available yet, and only named on this page: ${tools}. No step calls them.`,
			preview: (tools) =>
				`**Preview.** ${tools}: only once they are in your list. Until then, skip the steps that call them.`,
			steps: 'Steps',
			needsYes: '**Only after a clear yes from the user, for this exact action.**',
			fixture:
				'`$fixture.…` stands for a value read in an answer before, such as an identifier, or given by the user: never a value to guess.',
			limits: 'What an agent cannot do',
			skillSource: (id) =>
				`The server holds the latest version of this text: read it with \`doc_get\`, \`doc_id\` \`${id}\`, when a tool answers something this text does not expect. No price is written here: the answers tell what a start costs.`
		},
		examples: 'Examples',
		call: 'Call:',
		returns: 'Result:',
		placeholders: {
			fixture: '`$fixture.…` stands for a value of your own, such as an identifier.',
			any: '`$any` stands for any value.'
		}
	},
	fr: {
		reference: 'Référence des outils',
		generated: 'Généré depuis le contrat par `npm run gen` : [ne pas modifier](../README.md).',
		otherLanguage: 'English version',
		version: (version) => `Les outils de la version ${version} du contrat, par catégorie.`,
		tool: 'Outil',
		use: 'Usage',
		state: 'État',
		states: { stable: 'Disponible', preview: 'Aperçu', planned: 'Prévu' },
		notice: {
			preview:
				"**Aperçu.** Pas encore ouvert à tous : cet outil ne marche que s'il figure dans votre liste. Il peut encore changer.",
			planned: "**Prévu.** Cet outil n'est pas encore disponible."
		},
		deprecated: ({ since, link }) => `**Déprécié** depuis la ${since}. Utiliser ${link}.`,
		since: 'Depuis la version',
		runs: "Lieu d'exécution",
		runsOn: { hosted: 'Chez GripForge', local: 'Sur votre machine, dans le paquet npm' },
		scope: 'Portée de la clé',
		noScope: 'Aucune : marche sans clé',
		cost: 'Coût',
		costs: {
			free: 'Gratuit',
			confirmed:
				"Rien à confirmer tant que l'usage de la semaine de l'abonnement paie. Si des crédits ou une création incluse paieraient, le coût est annoncé et rien ne part avant `confirm`"
		},
		answer: 'Réponse',
		answers: {
			none: 'Tout de suite',
			job: 'Un travail, tout de suite. Il continue après la réponse.',
			confirmed:
				"Un travail, tout de suite : il continue après la réponse. Ou un coût à confirmer : rien n'a été lancé."
		},
		effect: 'Effet',
		effects: {
			read: 'Lit seulement',
			write: 'Écrit',
			destroy: 'Supprime ou arrête quelque chose'
		},
		repeat: 'Appelé deux fois avec les mêmes arguments',
		repeats: { true: "Même effet qu'une fois", false: 'Agit deux fois' },
		hides: 'Remplace, dans le paquet npm',
		relay: "Commande du SDK qu'il lance",
		mirrors: 'Page du site',
		needs: 'Besoin auquel il répond',
		arguments: 'Arguments',
		noArgument: 'Aucun.',
		result: 'Résultat',
		name: 'Nom',
		type: 'Type',
		required: 'Obligatoire',
		yes: 'oui',
		no: 'non',
		description: 'Description',
		errors: 'Erreurs',
		noError: 'Aucune qui lui soit propre.',
		code: 'Code',
		howToFix: 'Que faire',
		settings: {
			pages: 'Réglages de chaque page',
			title: (page) => `${page} : réglages`,
			coming: "**À venir.** Le site ne sert pas encore cette page. Ce qui suit est ce qu'elle prendra.",
			notOpened:
				"**À venir.** Aucun serveur n'ouvre encore cette page. Ce qui suit est ce qu'elle prendra.",
			comingMark: 'à venir',
			studio: "Ce que `studio_open` peut mettre en place : un onglet dans `tab`, le reste par son nom dans `settings`. GripForge vérifie les valeurs et écrit l'adresse. Une valeur hors de cette liste rend `validation.failed`. Rien ici n'enregistre quoi que ce soit.",
			creation:
				"Ce que `generation_open` peut choisir dans cette page. Pour chaque générateur : d'où il peut partir, puis les paramètres de `generator_get` que `params` peut porter. GripForge écrit l'adresse. Rien n'est lancé. Un texte à écrire et un fichier d'image ne sont jamais dans l'adresse : l'utilisateur les saisit.",
			tabs: 'Onglets',
			tab: 'Onglet',
			opens: "S'ouvre",
			embedded:
				"Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là.",
			normal: "Dans la page normale du site : l'utilisateur est connecté, et aucun travail ne la suit",
			only: (what) => `seulement ${what}`,
			onlyFor: {
				character: 'pour un personnage',
				texture: 'pour une texture, pas pour un ciel'
			},
			latestOnly: (tabs) =>
				`Ces onglets n'ouvrent que la version la plus récente : ${tabs}. Une autre \`version\` rend \`validation.failed\`.`,
			everyTab: 'Dans tous les onglets',
			noSetting: 'Ce studio ne prend aucun réglage.',
			argument: (name, use) => `${name} : ${use}`,
			image: "l'image de départ.",
			settingsOf: "l'asset dont les réglages sont repris.",
			job: 'une génération déjà lancée, montrée de nouveau. Ne donner alors ni `params` ni `asset_id`.',
			refused: 'refusé, avec `validation.failed`.',
			noParam:
				"Aucun paramètre de `generator_get` n'est encore listé pour cette page : celui qui est donné revient dans l'avertissement `page.not_filled`.",
			more: 'Aussi acceptés dans `params`',
			moreText: 'Des choix de la page elle-même. `generator_get` ne les liste pas toujours.',
			name: 'Nom',
			value: 'Valeur',
			needs: 'Demande',
			effect: "Ce que c'est",
			prepares: "Prépare un changement, que l'utilisateur peut enregistrer.",
			notEmbedded: 'Seulement dans la page normale du site.',
			notCarried:
				"Aucune page ne le prend encore : l'avertissement `page.not_filled` le nomme, et vous donnez le texte à l'utilisateur, qui le saisit.",
			or: 'ou',
			number: 'nombre',
			from: (min, max) => `de ${min} à ${max}`,
			numbers: (count) => `liste de ${count} nombres`,
			names: (max) => `liste de textes, ${max} au plus`,
			record: 'objet : un nombre par nom,',
			object: 'objet : ',
			pairs: 'objet : une valeur par nom',
			text: 'texte',
			freeText: (max) => `texte libre, ${max} caractères au plus`
		},
		guides: {
			all: 'Recettes',
			recipe: 'Recette',
			generated:
				'Généré depuis le contrat par `npm run gen` : [ne pas modifier](../README.md).',
			readWith: (id) =>
				`Un agent lit cette page avec \`doc_get\` : son \`doc_id\` est \`${id}\`.`,
			planned: (tools) =>
				`**Prévu.** Pas encore disponible : ${tools}. Une étape qui en appelle un ne se fait qu'une fois l'outil dans votre liste.`,
			plannedNamed: (tools) =>
				`Pas encore disponibles, et seulement nommés dans cette page : ${tools}. Aucune étape ne les appelle.`,
			preview: (tools) =>
				`**Aperçu.** ${tools} : seulement une fois dans votre liste. D'ici là, sauter les étapes qui les appellent.`,
			steps: 'Étapes',
			needsYes:
				"**Seulement après un oui clair de l'utilisateur, pour cette action précise.**",
			fixture:
				"`$fixture.…` remplace une valeur lue dans une réponse d'avant, comme un identifiant, ou donnée par l'utilisateur : jamais une valeur à deviner.",
			limits: "Ce qu'un agent ne peut pas faire",
			skillSource: (id) =>
				`Le serveur détient la dernière version de ce texte : la lire avec \`doc_get\`, \`doc_id\` \`${id}\`, quand un outil répond ce que ce texte n'attend pas. Aucun prix n'est écrit ici : les réponses disent ce que coûte un lancement.`
		},
		examples: 'Exemples',
		call: 'Appel :',
		returns: 'Résultat :',
		placeholders: {
			fixture: '`$fixture.…` remplace une valeur à vous, comme un identifiant.',
			any: "`$any` remplace n'importe quelle valeur."
		}
	}
}
