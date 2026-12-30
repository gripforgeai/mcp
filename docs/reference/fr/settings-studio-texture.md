# Studio Texture et ciel : réglages

[Référence des outils](README.md) / [studio_open](studio_open.md)

Ce que `studio_open` peut mettre en place : un onglet dans `tab`, le reste par son nom dans `settings`. GripForge vérifie les valeurs et écrit l'adresse. Une valeur hors de cette liste rend `validation.failed`. Rien ici n'enregistre quoi que ce soit.

## Onglets

| Onglet | S'ouvre |
| --- | --- |
| `texture` | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |
| `pinceau` | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |
| `cartes`, seulement pour une texture, pas pour un ciel | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |
| `phrase` | Dans la page normale du site : l'utilisateur est connecté, et aucun travail ne la suit |

## Dans tous les onglets

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `compare` | nombre de 1 à 999999 | `view` = `3d` ou `both` | Numéro de la version montrée derrière le rideau avant / après. |
| `curtain` | nombre de 0 à 97 | `view` = `3d` ou `both` | Place du rideau avant / après, en % ; 0 le ferme. |
| `view` | `flat`, `3d`, `both` |  | Image à plat, vue 3D, ou les deux. |
| `mosaic` | `true`, `false` | seulement pour une texture, pas pour un ciel | Répète l’image dans la vue à plat. |
| `material` | nombre de 0 à 999 | seulement pour une texture, pas pour un ciel, `view` = `3d` ou `both` | Matériau du modèle 3D qui porte la texture, par son rang dans le fichier à partir de 0. Seulement dans la page normale du site. |
| `shape` | `plane`, `cube`, `sphere`, `cylinder` | seulement pour une texture, pas pour un ciel, `view` = `3d` ou `both` | Forme simple qui porte la texture en 3D ; `model` est alors ignoré. |
| `shape` | `mesh` | seulement pour une texture, pas pour un ciel, `view` = `3d` ou `both` | La texture est portée par un modèle 3D (`model`). Seulement dans la page normale du site. |
| `model` | texte | seulement pour une texture, pas pour un ciel, `view` = `3d` ou `both` | Identifiant du modèle 3D qui porte la texture ; `shape` absent, ou `mesh`. Seulement dans la page normale du site. |
| `source` | `community` | seulement pour une texture, pas pour un ciel, `view` = `3d` ou `both`, `model` | `community` : `model` est une version publiée de la communauté, montrée sans copie ; absent, un de vos modèles. Seulement dans la page normale du site. |
| `seamless` | `true`, `false` | seulement pour une texture, pas pour un ciel | Raccorde les bords de la texture. Prépare un changement, que l'utilisateur peut enregistrer. |
| `tile` | nombre de 0.01 à 100 | seulement pour une texture, pas pour un ciel, `seamless` = `true` | Côté d’un carreau, en mètres. Prépare un changement, que l'utilisateur peut enregistrer. |
| `display` | `texture`, `wire`, `wireOnly`, `clay`, `color`, `roughness`, `metalness`, `normals`, `uv` | seulement pour une texture, pas pour un ciel, `view` = `3d` ou `both` | Façon dont la vue 3D dessine le modèle : texturé, fil de fer, argile ou un seul canal. |
| `light` | `neutral`, `studio`, `sky`, `sunset`, `night` | seulement pour une texture, pas pour un ciel, `view` = `3d` ou `both` | Éclairage de la vue 3D. |
| `floor` | `true`, `false` | seulement pour une texture, pas pour un ciel, `view` = `3d` ou `both` | Montre le sol. |
| `etalon` | `off`, `mannequin`, `cube` | seulement pour une texture, pas pour un ciel, `view` = `3d` ou `both` | Repère d’échelle à côté du modèle ; ne lance pas la mise au format jeu payante. |
| `etalonSize` | nombre de 0.01 à 100 | seulement pour une texture, pas pour un ciel, `view` = `3d` ou `both`, `etalon` = `cube` | Arête de la caisse repère, en mètres. |
| `etalonX` | nombre de -100 à 100 | seulement pour une texture, pas pour un ciel, `view` = `3d` ou `both`, `etalon` = `cube` | Décalage de la caisse repère sur le côté, en mètres. |
| `etalonZ` | nombre de -100 à 100 | seulement pour une texture, pas pour un ciel, `view` = `3d` ou `both`, `etalon` = `cube` | Décalage de la caisse repère en profondeur, en mètres. |

## Onglet `texture`

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `map` | `color`, `normal`, `height`, `roughness`, `metallic`, `occlusion`, `opacity`, `emissive` | seulement pour une texture, pas pour un ciel | Carte montrée à plat ; ignorée si la texture ne l’a pas. |
| `adjust` | objet : `brightness` de -30 à 30, `contrast` de 0.5 à 2, `saturation` de 0 à 2.5, `hue` de -180 à 180, `warmth` de -30 à 30, `roughness` de 0 à 3, `metal` de 0 à 3, `normal` de 0 à 3, `cleanMetal` de 0 à 1, `matte` de 0 à 1, `matteMetal` de 0 à 1, `grain` de 0 à 0.2, `occlusion` de 0 à 3, `glow` de 0 à 4, `glowThreshold` de 0 à 100 |  | Réglages de couleur et de matière montrés en direct, ni cuits ni enregistrés. Prépare un changement, que l'utilisateur peut enregistrer. |

## Onglet `pinceau`

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `tool` | `move`, `brush`, `eraser`, `blur`, `stamp`, `fill`, `pick` |  | Outil en main ; `move` tourne et déplace la vue sans peindre. |
| `target` | `color`, `roughness`, `metallic`, `height`, `opacity`, `emissive`, `zone` | seulement pour une texture, pas pour un ciel | Couche que peint le pinceau. |
| `target` | `color`, `zone` |  | Ce que peint le pinceau sur un ciel. |
| `size` | nombre de 1 à 1024 |  | Taille du pinceau, en pixels de l’image ; plafonnée à l’image. |
| `hardness` | nombre de 0 à 100 |  | Dureté du pinceau, en %. |
| `strength` | nombre de 0 à 100 |  | Force du pinceau, en %. |
| `tolerance` | nombre de 0 à 100 |  | Tolérance de couleur du remplissage, en %. |
| `color` | `#rrggbb` | `target` = `color` ou `emissive` | Couleur peinte, ou lueur peinte. |
| `level` | nombre de 0 à 100 | `target` = `roughness` ou `metallic` ou `opacity` | Dose peinte pour cette couche, en %. |
| `relief` | `raise`, `dig`, `smooth` | `target` = `height` | Ce que le pinceau fait au relief. |

## Onglet `cartes`

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `map` | `color`, `normal`, `height`, `roughness`, `metallic`, `occlusion`, `opacity`, `emissive` | seulement pour une texture, pas pour un ciel | Carte montrée à plat ; ignorée si la texture ne l’a pas. |
| `adjust` | objet : `brightness` de -30 à 30, `contrast` de 0.5 à 2, `saturation` de 0 à 2.5, `hue` de -180 à 180, `warmth` de -30 à 30, `roughness` de 0 à 3, `metal` de 0 à 3, `normal` de 0 à 3, `cleanMetal` de 0 à 1, `matte` de 0 à 1, `matteMetal` de 0 à 1, `grain` de 0 à 0.2, `occlusion` de 0 à 3, `glow` de 0 à 4, `glowThreshold` de 0 à 100 |  | Réglages de couleur et de matière montrés en direct, ni cuits ni enregistrés. Prépare un changement, que l'utilisateur peut enregistrer. |

## Onglet `phrase`

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `map` | `color`, `normal`, `height`, `roughness`, `metallic`, `occlusion`, `opacity`, `emissive` | seulement pour une texture, pas pour un ciel | Carte montrée à plat ; ignorée si la texture ne l’a pas. |
| `request` | texte libre, 500 caractères au plus |  | Ce qu’il faut changer sur la texture ou le ciel, en mots. Texte libre, posé dans le champ : porté par la session de la page intégrée, jamais par l’adresse. Rien n’est lancé. Prépare un changement, que l'utilisateur peut enregistrer. Aucune page ne le prend encore : l'avertissement `page.not_filled` le nomme, et vous donnez le texte à l'utilisateur, qui le saisit. |
| `tool` | `move`, `brush`, `eraser`, `fill` |  | Outil qui cerne la zone de la demande en mots. |
| `size` | nombre de 1 à 1024 |  | Taille de l’outil qui cerne la zone, en pixels de l’image ; plafonnée à l’image. |
