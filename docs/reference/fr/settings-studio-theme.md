# Studio Thème de HUD : réglages

[Référence des outils](README.md) / [studio_open](studio_open.md)

Ce que `studio_open` peut mettre en place : un onglet dans `tab`, le reste par son nom dans `settings`. GripForge vérifie les valeurs et écrit l'adresse. Une valeur hors de cette liste rend `validation.failed`. Rien ici n'enregistre quoi que ce soit.

## Onglets

| Onglet | S'ouvre |
| --- | --- |
| `colors` | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |
| `shapes` | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |
| `texts` | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |
| `icons` | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |
| `request` | Dans la page normale du site : l'utilisateur est connecté, et aucun travail ne la suit |

## Dans tous les onglets

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `request` | texte libre, 500 caractères au plus | `tab` = `request` | Le thème voulu, en mots. Texte libre, posé dans le champ : porté par la session de la page intégrée, jamais par l’adresse. Rien n’est lancé. Prépare un changement, que l'utilisateur peut enregistrer. Aucune page ne le prend encore : l'avertissement `page.not_filled` le nomme, et vous donnez le texte à l'utilisateur, qui le saisit. |
