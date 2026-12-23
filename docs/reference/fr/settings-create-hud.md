# Créer un HUD : réglages

[Référence des outils](README.md) / [generation_open](generation_open.md)

Ce que `generation_open` peut choisir dans cette page. Pour chaque générateur : d'où il peut partir, puis les paramètres de `generator_get` que `params` peut porter. GripForge écrit l'adresse. Rien n'est lancé. Un texte à écrire et un fichier d'image ne sont jamais dans l'adresse : l'utilisateur les saisit.

## `hud.concept`

- `asset_id` : refusé, avec `validation.failed`.
- `job_id` : une génération déjà lancée, montrée de nouveau. Ne donner alors ni `params` ni `asset_id`.

| Nom | Ce que c'est |
| --- | --- |
| `design` | Dessiné avec le styleguide, ou en style libre. |
| `variantes` | Nombre d’images proposées. |

## `hud.detect`

- `asset_id` : l'image de départ.
- `job_id` : une génération déjà lancée, montrée de nouveau. Ne donner alors ni `params` ni `asset_id`.

| Nom | Ce que c'est |
| --- | --- |
| `design` | Dessiné avec le styleguide, ou en style libre. |
