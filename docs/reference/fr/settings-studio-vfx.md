# Studio VFX : réglages

[Référence des outils](README.md) / [studio_open](studio_open.md)

Ce que `studio_open` peut mettre en place : un onglet dans `tab`, le reste par son nom dans `settings`. GripForge vérifie les valeurs et écrit l'adresse. Une valeur hors de cette liste rend `validation.failed`. Rien ici n'enregistre quoi que ce soit.

## Onglets

| Onglet | S'ouvre |
| --- | --- |
| `editor` | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |
| `source` | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |

## Onglet `editor`

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `request` | texte libre, 500 caractères au plus |  | Ce qu’il faut changer sur l’effet, en mots. Texte libre, posé dans le champ : porté par la session de la page intégrée, jamais par l’adresse. Rien n’est lancé. Prépare un changement, que l'utilisateur peut enregistrer. Aucune page ne le prend encore : l'avertissement `page.not_filled` le nomme, et vous donnez le texte à l'utilisateur, qui le saisit. |
