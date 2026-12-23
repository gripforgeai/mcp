# Créer un thème de HUD : réglages

[Référence des outils](README.md) / [generation_open](generation_open.md)

Ce que `generation_open` peut choisir dans cette page : noms et valeurs pour `params`, les mêmes que dans `generator_get`. GripForge écrit l'adresse. Rien n'est lancé. Un texte à écrire et un fichier d'image ne sont jamais dans l'adresse : l'utilisateur les saisit ; une image qui est déjà un asset va dans `asset_id`.

## `hud.theme`

La page ne prend dans son adresse aucun paramètre de ce générateur.

## Aussi acceptés dans `params`

Des choix de la page, pour les générateurs qui les ont.

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `start` | `gripforge`, `blue`, `cartoon-bright`, `cyberpunk-neon`, `fantasy-medieval`, `horror-dark`, `military`, `minimal-clean`, `retro-pixel`, `scifi-lowpoly` |  | Thème dont part le nouveau. Prépare un changement, que l'utilisateur peut enregistrer. |
