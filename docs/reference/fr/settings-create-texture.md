# Créer une texture ou un ciel : réglages

[Référence des outils](README.md) / [generation_open](generation_open.md)

Ce que `generation_open` peut choisir dans cette page : noms et valeurs pour `params`, les mêmes que dans `generator_get`. GripForge écrit l'adresse. Rien n'est lancé. Un texte à écrire et un fichier d'image ne sont jamais dans l'adresse : l'utilisateur les saisit ; une image qui est déjà un asset va dans `asset_id`.

## `texture.generate`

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

| Nom | Ce que c'est |
| --- | --- |
| `moment` | Moment du ciel. |
| `meteo` | Météo du ciel. |
| `style` | Style du dessin. |
| `resolution` | Résolution de l’image. |
| `variantes` | Nombre d’images proposées. |
