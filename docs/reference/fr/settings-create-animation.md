# Créer une animation : réglages

[Référence des outils](README.md) / [generation_open](generation_open.md)

Ce que `generation_open` peut choisir dans cette page. Pour chaque générateur : d'où il peut partir, puis les paramètres de `generator_get` que `params` peut porter. GripForge écrit l'adresse. Rien n'est lancé. Un texte à écrire et un fichier d'image ne sont jamais dans l'adresse : l'utilisateur les saisit.

## `animation.generate`

- `asset_id` : refusé, avec `validation.failed`.
- `job_id` : refusé, avec `validation.failed`.

Aucun paramètre de `generator_get` n'est encore listé pour cette page : celui qui est donné revient dans l'avertissement `page.not_filled`.

## Aussi acceptés dans `params`

Des choix de la page elle-même. `generator_get` ne les liste pas toujours.

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `kind` | `face` |  | Ouvre la page sur une animation du visage, filmée à la webcam sur un personnage du compte, ou faite à la main au studio Animation : aucune génération, rien n’est débité ; animation du corps si absent. Prépare un changement, que l'utilisateur peut enregistrer. |
