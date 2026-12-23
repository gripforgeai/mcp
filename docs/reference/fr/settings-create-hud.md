# Créer un HUD : réglages

[Référence des outils](README.md) / [generation_open](generation_open.md)

Ce que `generation_open` peut choisir dans cette page : noms et valeurs pour `params`, les mêmes que dans `generator_get`. GripForge écrit l'adresse. Rien n'est lancé. Un texte à écrire et un fichier d'image ne sont jamais dans l'adresse : l'utilisateur les saisit ; une image qui est déjà un asset va dans `asset_id`.

## `hud.concept`

| Nom | Ce que c'est |
| --- | --- |
| `variantes` | Nombre d’images proposées. |

## `hud.detect`

La page ne prend dans son adresse aucun paramètre de ce générateur.

## Aussi acceptés dans `params`

Des choix de la page, pour les générateurs qui les ont.

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `design` | `styleguide`, `free` |  | Dessiné avec le styleguide, ou en style libre. Prépare un changement, que l'utilisateur peut enregistrer. |
