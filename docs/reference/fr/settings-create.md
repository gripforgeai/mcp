# Créer un modèle 3D : réglages

[Référence des outils](README.md) / [generation_open](generation_open.md)

Ce que `generation_open` peut choisir dans cette page : noms et valeurs pour `params`, les mêmes que dans `generator_get`. GripForge écrit l'adresse. Rien n'est lancé. Un texte à écrire et un fichier d'image ne sont jamais dans l'adresse : l'utilisateur les saisit ; une image qui est déjà un asset va dans `asset_id`.

## `model3d.generate`

| Nom | Ce que c'est |
| --- | --- |
| `type` | Type du modèle. |
| `profil` | Qualité. |
| `peau` | Peau d’un personnage. |
| `matieres` | Matières ajoutées au modèle. |
| `triangles` | Nombre de triangles visé. |
| `options` | Options cochées, à la place de celles cochées d’office pour ce type. |
| `style` | Style du dessin ; seulement en partant d’un texte, ni montré ni envoyé avec une image. |

## `image.generate`

La page ne prend dans son adresse aucun paramètre de ce générateur.
