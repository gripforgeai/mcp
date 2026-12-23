# Créer une texture ou un ciel : réglages

[Référence des outils](README.md) / [generation_open](generation_open.md)

Ce que `generation_open` peut choisir dans cette page. Pour chaque générateur : d'où il peut partir, puis les paramètres de `generator_get` que `params` peut porter. GripForge écrit l'adresse. Rien n'est lancé. Un texte à écrire et un fichier d'image ne sont jamais dans l'adresse : l'utilisateur les saisit.

## `texture.generate`

- `asset_id` : l'asset dont les réglages sont repris.
- `job_id` : refusé, avec `validation.failed`.

| Nom | Ce que c'est |
| --- | --- |
| `matiere` | Matière de la texture. |
| `theme` | Univers de la texture. |
| `pose` | Texture répétée ou image seule. |
| `taille` | Côté d’un carreau, en mètres. |
| `format` | Format de l’image. |
| `options` | Options cochées. |
| `style` | Style du dessin. |
| `resolution` | Résolution de l’image. |
| `variantes` | Nombre d’images proposées. |

## `sky.generate`

- `asset_id` : l'asset dont les réglages sont repris.
- `job_id` : refusé, avec `validation.failed`.

| Nom | Ce que c'est |
| --- | --- |
| `moment` | Moment du ciel. |
| `meteo` | Météo du ciel. |
| `style` | Style du dessin. |
| `resolution` | Résolution de l’image. |
| `variantes` | Nombre d’images proposées. |
