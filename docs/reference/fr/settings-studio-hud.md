# Studio HUD : réglages

[Référence des outils](README.md) / [studio_open](studio_open.md)

Ce que `studio_open` peut mettre en place : un onglet dans `tab`, le reste par son nom dans `settings`. GripForge vérifie les valeurs et écrit l'adresse. Une valeur hors de cette liste rend `validation.failed`. Rien ici n'enregistre quoi que ce soit.

## Onglets

| Onglet | S'ouvre |
| --- | --- |
| `request` | Dans la page normale du site : l'utilisateur est connecté, et aucun travail ne la suit |
| `settings` | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |
| `code` | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |

## Dans tous les onglets

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `compare` | nombre de 1 à 999999 |  | Numéro de la version montrée derrière le rideau avant / après. |
| `curtain` | nombre de 0 à 97 | `compare` | Place du rideau avant / après, en % ; 0 le ferme. |
| `language` | texte |  | Langue des textes du HUD, parmi celles du HUD. |
| `settings` | objet : une valeur par nom |  | Réglages gratuits déclarés par le HUD : `nom:valeur`, `values.nom:valeur` ou `--variable:#rrggbb` ; interrupteurs (1 ou 0), nombres, choix et couleurs seulement. Prépare un changement, que l'utilisateur peut enregistrer. |
| `design` | `styleguide`, `free` |  | Dessiné avec le styleguide, ou en style libre. Prépare un changement, que l'utilisateur peut enregistrer. |
| `screen` | `element`, `computer`, `phone` |  | Aperçu : l’élément seul, un écran d’ordinateur ou un téléphone. |
| `direction` | `landscape`, `portrait` | `screen` = `phone` | Sens du téléphone. |
| `backdrop` | `scene`, `light`, `dark` |  | Fond de l’aperçu. |
| `sample` | texte |  | Scène d’exemple du HUD montrée, par son nom ; ignorée si elle est inconnue. |
| `theme` | texte |  | Thème porté par l’aperçu seulement : identifiant d’un thème, ou `none`. Seulement dans la page normale du site. |

## Onglet `request`

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `tool` | `select`, `brush`, `eraser`, `rect` |  | Outil qui désigne ce que vise la demande : choisir des éléments ou dessiner une zone. |
| `size` | nombre de 2.5 à 100 |  | Taille du pinceau de zone, en % de la plus grande. |
| `elements` | liste de textes, 30 au plus |  | Éléments visés par la demande, par leur repère dans le HUD (`data-gf-id`) ou `balise.classe` ; un repère inconnu est ignoré. |
| `request` | texte libre, 500 caractères au plus |  | Ce qu’il faut changer sur le HUD, en mots. Texte libre, posé dans le champ : porté par la session de la page intégrée, jamais par l’adresse. Rien n’est lancé. Prépare un changement, que l'utilisateur peut enregistrer. Aucune page ne le prend encore : l'avertissement `page.not_filled` le nomme, et vous donnez le texte à l'utilisateur, qui le saisit. |

## Onglet `code`

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `elements` | liste de textes, 30 au plus |  | Éléments visés par la demande, par leur repère dans le HUD (`data-gf-id`) ou `balise.classe` ; un repère inconnu est ignoré. |
| `file` | texte |  | Fichier de code montré, par son chemin ; ignoré s’il est inconnu. |
