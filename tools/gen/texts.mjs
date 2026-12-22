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
			preview: '**Preview.** This tool may still change.',
			planned: '**Planned.** This tool is not available yet.'
		},
		deprecated: ({ since, link }) => `**Deprecated** since ${since}. Use ${link}.`,
		category: 'Category',
		since: 'Since version',
		runs: 'Runs',
		runsOn: { hosted: 'On GripForge', local: 'On your machine, in the npm package' },
		scope: 'Scope of the key',
		cost: 'Cost',
		costs: { free: 'Free', quoted: 'May cost credits, never more than `max_cost`' },
		answer: 'Answer',
		answers: {
			none: 'At once',
			job: 'A job, at once. The work goes on after the answer.'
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
			preview: '**Aperçu.** Cet outil peut encore changer.',
			planned: "**Prévu.** Cet outil n'est pas encore disponible."
		},
		deprecated: ({ since, link }) => `**Déprécié** depuis la ${since}. Utiliser ${link}.`,
		category: 'Catégorie',
		since: 'Depuis la version',
		runs: "Lieu d'exécution",
		runsOn: { hosted: 'Chez GripForge', local: 'Sur votre machine, dans le paquet npm' },
		scope: 'Portée de la clé',
		cost: 'Coût',
		costs: {
			free: 'Gratuit',
			quoted: 'Peut coûter des crédits, jamais plus que `max_cost`'
		},
		answer: 'Réponse',
		answers: {
			none: 'Tout de suite',
			job: 'Un travail, tout de suite. Il continue après la réponse.'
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
		examples: 'Exemples',
		call: 'Appel :',
		returns: 'Résultat :',
		placeholders: {
			fixture: '`$fixture.…` remplace une valeur à vous, comme un identifiant.',
			any: "`$any` remplace n'importe quelle valeur."
		}
	}
}
