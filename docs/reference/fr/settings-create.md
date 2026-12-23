# Créer un modèle 3D : réglages

[Référence des outils](README.md) / [generation_open](generation_open.md)

Ce que `generation_open` peut choisir dans cette page. Pour chaque générateur : d'où il peut partir, puis les paramètres de `generator_get` que `params` peut porter. GripForge écrit l'adresse. Rien n'est lancé. Un texte à écrire et un fichier d'image ne sont jamais dans l'adresse : l'utilisateur les saisit.

## `model3d.generate`

- `asset_id` : l'image de départ.
- `job_id` : refusé, avec `validation.failed`.

| Nom | Ce que c'est |
| --- | --- |
| `type` | Type du modèle. |
| `profil` | Qualité. |
| `peau` | Peau d’un personnage. |
| `matieres` | Matières ajoutées au modèle. |
| `triangles` | Nombre de triangles visé. |
| `options` | Options cochées, à la place de celles cochées d’office pour ce type. |

## `image.generate`

- `asset_id` : refusé, avec `validation.failed`.
- `job_id` : une génération déjà lancée, montrée de nouveau. Ne donner alors ni `params` ni `asset_id`.

Aucun paramètre de `generator_get` n'est encore listé pour cette page : celui qui est donné revient dans l'avertissement `page.not_filled`.
