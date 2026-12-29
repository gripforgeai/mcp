# Studio Modèle 3D : réglages

[Référence des outils](README.md) / [studio_open](studio_open.md)

Ce que `studio_open` peut mettre en place : un onglet dans `tab`, le reste par son nom dans `settings`. GripForge vérifie les valeurs et écrit l'adresse. Une valeur hors de cette liste rend `validation.failed`. Rien ici n'enregistre quoi que ce soit.

## Onglets

| Onglet | S'ouvre |
| --- | --- |
| `preview` | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |
| `mesh` | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |
| `texture` | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |
| `rig` | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |
| `face`, seulement pour un personnage | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |
| `dressing` | Dans la page normale du site : l'utilisateur est connecté, et aucun travail ne la suit |
| `animation` | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |
| `export` | Seul dans sa page, sans connexion, avec un travail à suivre. Dans la page normale du site quand un réglage n'est lu que là. |

Ces onglets n'ouvrent que la version la plus récente : `dressing`. Une autre `version` rend `validation.failed`.

## Dans tous les onglets

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `compare` | nombre de 1 à 999999 |  | Numéro de la version montrée derrière le rideau avant / après ; ignoré si `paint` est présent. |
| `curtain` | nombre de 0 à 97 |  | Place du rideau avant / après, en % ; 0 le ferme. |
| `light` | `neutral`, `studio`, `sky`, `sunset` |  | Éclairage de la vue 3D. |
| `etalon` | `off`, `mannequin`, `cube` |  | Repère d’échelle à côté du modèle ; ne lance pas la mise au format jeu payante. |
| `etalonSize` | nombre de 0.01 à 100 | `etalon` = `cube` | Arête de la caisse repère, en mètres. |
| `etalonX` | nombre de -100 à 100 | `etalon` = `cube` | Décalage de la caisse repère sur le côté, en mètres. |
| `etalonZ` | nombre de -100 à 100 | `etalon` = `cube` | Décalage de la caisse repère en profondeur, en mètres. |

## Onglet `preview`

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `floor` | `true`, `false` |  | Montre le sol. |

## Onglet `mesh`

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `display` | `texture`, `wire`, `wireOnly`, `clay`, `color`, `roughness`, `metalness`, `normals`, `uv` |  | Façon dont la vue 3D dessine le modèle : texturé, fil de fer, argile ou un seul canal. |
| `floor` | `true`, `false` |  | Montre le sol. |
| `unit` | `m`, `percent` |  | Unité des champs de taille : mètres ou pour cent. |
| `lock` | `true`, `false` |  | Garde les proportions pendant la saisie d’une taille. |
| `scale` | liste de 1 ou 3 nombres de 0.0001 à 10000 |  | Facteur d’échelle, un pour tout ou largeur, hauteur, profondeur ; montré en aperçu. Prépare un changement, que l'utilisateur peut enregistrer. |
| `turn` | liste de textes, 24 au plus |  | Quarts de tour, dans l’ordre, par axe ; `-` tourne dans l’autre sens. Prépare un changement, que l'utilisateur peut enregistrer. |
| `ground` | `true`, `false` |  | Pose le modèle au sol. Prépare un changement, que l'utilisateur peut enregistrer. |
| `pivot` | `bottom-center`, `center`, `origin` |  | Où va l’origine du modèle. Prépare un changement, que l'utilisateur peut enregistrer. |

## Onglet `texture`

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `display` | `texture`, `wire`, `wireOnly`, `clay`, `color`, `roughness`, `metalness`, `normals`, `uv` |  | Façon dont la vue 3D dessine le modèle : texturé, fil de fer, argile ou un seul canal. |
| `light` | `night` | `paint` = `brush` ou `phrase` | Éclairage de nuit, offert seulement pinceau ouvert. |
| `floor` | `true`, `false` |  | Montre le sol. |
| `material` | nombre de 0 à 999 |  | Matériau réglé ou peint, par son rang dans le fichier à partir de 0 ; tout le modèle si absent. |
| `adjust` | objet : `brightness` de -30 à 30, `contrast` de 0.5 à 2, `saturation` de 0 à 2.5, `hue` de -180 à 180, `warmth` de -30 à 30, `roughness` de 0 à 3, `metal` de 0 à 3, `normal` de 0 à 3, `cleanMetal` de 0 à 1, `matte` de 0 à 1, `matteMetal` de 0 à 1, `grain` de 0 à 0.2, `occlusion` de 0 à 3, `glow` de 0 à 4, `glowThreshold` de 0 à 100 |  | Réglages de couleur et de matière montrés en direct, ni cuits ni enregistrés ; ignorés si `paint` est présent. Prépare un changement, que l'utilisateur peut enregistrer. |
| `paint` | `brush` |  | Ouvre le pinceau sur les images du fichier enregistré. |
| `paint` | `phrase` |  | Ouvre la retouche en mots ; rien n’est lancé. La demande elle-même se donne par `request`. Seulement dans la page normale du site. |
| `view` | `flat`, `3d`, `both` | `paint` = `brush` ou `phrase` | Image à plat, vue 3D, ou les deux. |
| `mosaic` | `true`, `false` | `paint` = `brush` ou `phrase` | Répète l’image dans la vue à plat. |
| `request` | texte libre, 500 caractères au plus | `paint` = `phrase` | Ce qu’il faut changer sur le matériau ouvert, en mots. Texte libre, posé dans le champ : porté par la session de la page intégrée, jamais par l’adresse. Rien n’est lancé. Prépare un changement, que l'utilisateur peut enregistrer. Aucune page ne le prend encore : l'avertissement `page.not_filled` le nomme, et vous donnez le texte à l'utilisateur, qui le saisit. |
| `tool` | `move`, `brush`, `eraser`, `blur`, `stamp`, `fill`, `pick` | `paint` = `brush` | Outil en main ; `move` tourne et déplace la vue sans peindre. |
| `tool` | `move`, `brush`, `eraser`, `fill` | `paint` = `phrase` | Outil qui cerne la zone de la demande en mots. Seulement dans la page normale du site. |
| `target` | `color`, `roughness`, `metallic`, `height`, `opacity`, `emissive`, `zone` | `paint` = `brush` | Couche que peint le pinceau. |
| `size` | nombre de 1 à 1024 | `paint` = `brush` | Taille du pinceau, en pixels de l’image ; plafonnée à l’image. |
| `size` | nombre de 1 à 1024 | `paint` = `phrase` | Taille de l’outil qui cerne la zone, en pixels de l’image ; plafonnée à l’image. Seulement dans la page normale du site. |
| `hardness` | nombre de 0 à 100 | `paint` = `brush` | Dureté du pinceau, en %. |
| `strength` | nombre de 0 à 100 | `paint` = `brush` | Force du pinceau, en %. |
| `tolerance` | nombre de 0 à 100 | `paint` = `brush` | Tolérance de couleur du remplissage, en %. |
| `color` | `#rrggbb` | `paint` = `brush`, `target` = `color` ou `emissive` | Couleur peinte, ou lueur peinte. |
| `level` | nombre de 0 à 100 | `paint` = `brush`, `target` = `roughness` ou `metallic` ou `opacity` | Dose peinte pour cette couche, en %. |
| `relief` | `raise`, `dig`, `smooth` | `paint` = `brush`, `target` = `height` | Ce que le pinceau fait au relief. |

## Onglet `rig`

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `display` | `texture`, `clay` | `sub` = `skeleton` | Peau du modèle dans ses couleurs, ou en argile grise. |
| `sub` | `skeleton`, `weights` |  | Page de l’onglet : le squelette ou les poids de la peau. |
| `bone` | texte |  | Os choisi, par son nom dans le fichier ; ignoré s’il est inconnu. |
| `bones` | `true`, `false` |  | Montre les os sur la page ouverte. |
| `handle` | `rotate`, `move` | `sub` = `skeleton` | Poignée sur l’os : `rotate` le pose, `move` ajuste sa place. |
| `gizmo` | `true`, `false` | `sub` = `skeleton` | Montre la poignée sur l’os choisi. |
| `target` | `weights`, `zones` | `sub` = `weights` | Ce que peint le pinceau : les poids de l’os ou les zones de la peau. |
| `zone` | `soft`, `rigid`, `cloth`, `frozen` | `sub` = `weights`, `target` = `zones` | Zone de peau peinte. |
| `tool` | `brush`, `eraser`, `blur`, `pick`, `fill`, `select` | `sub` = `weights` | Outil du pinceau des poids ; `select` choisit un os d’un clic sur la peau. |
| `size` | nombre de 0.1 à 100 | `sub` = `weights` | Taille du pinceau, en cm. |
| `level` | nombre de 0 à 100 | `sub` = `weights` | Poids visé, en %. |
| `strength` | nombre de 0 à 100 | `sub` = `weights` | Force du pinceau, en %. |
| `hardness` | nombre de 0 à 100 | `sub` = `weights` | Dureté du pinceau, en %. |
| `symmetry` | `true`, `false` | `sub` = `weights` | Peint les deux côtés du corps. |
| `show` | `none`, `weight`, `map`, `zones` | `sub` = `weights` | Coloration de la peau : aucune, un os, tous les os ou les zones. |

## Onglet `face`

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `floor` | `true`, `false` |  | Montre le sol. |
| `sub` | `points`, `sliders`, `animations` | seulement pour un personnage | Page de l’onglet : les points du visage, les curseurs ou les animations du visage. |
| `point` | texte | seulement pour un personnage, `sub` = `points` | Point du visage choisi ; ignoré s’il est inconnu. |
| `symmetry` | `true`, `false` | seulement pour un personnage, `sub` = `points` | Déplace les deux côtés du visage. |
| `size` | nombre de 30 à 120 | seulement pour un personnage, `sub` = `points` | Zone déplacée par un point, en % de la largeur du visage. |
| `expression` | objet : un nombre par nom, de 0 à 100 | seulement pour un personnage | Expression essayée sur le modèle, en % par forme du fichier ; jamais enregistrée. |
| `eyes` | objet : `leftHeight` de -3 à 3, `leftCentre` de -3 à 3, `rightHeight` de -3 à 3, `rightCentre` de -3 à 3 | seulement pour un personnage | Centrage des yeux essayé sur le modèle, en mm ; jamais enregistré. |
| `gaze` | `true`, `false` | seulement pour un personnage | Le regard suit la caméra. |
| `iris` | objet : `hue` de -360 à 360, `saturation` de 0 à 10, `glow` de 0 à 100 | seulement pour un personnage | Couleur de l’iris et lueur des yeux, si le fichier le permet ; enregistrées avec la version. Prépare un changement, que l'utilisateur peut enregistrer. |
| `eye` | `left`, `right` | seulement pour un personnage | Œil choisi, quand les yeux sont des globes. |
| `handle` | `rotate`, `move` | seulement pour un personnage | Poignée sur l’œil choisi, quand les yeux sont des globes. |

## Onglet `dressing`

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `floor` | `true`, `false` |  | Montre le sol. |
| `sub` | `pieces`, `capes` |  | Page de l’onglet : les pièces ou les capes. |
| `piece` | texte |  | Pièce choisie, parmi celles déjà posées ; ignorée si elle est inconnue. |
| `handle` | `rotate`, `move`, `scale` |  | Poignée sur la pièce choisie. |
| `bank` | `true`, `false` |  | Ouvre la banque de pièces. |

## Onglet `animation`

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `floor` | `true`, `false` |  | Montre le sol. |
| `clip` | texte |  | Clip joué sur le modèle, par son nom dans le fichier ; ignoré s’il est inconnu. |
| `speed` | nombre de 0.5 à 2 |  | Vitesse de lecture ; ne change pas le clip. |
| `bones` | `true`, `false` |  | Montre les os. |
| `arms` | objet : `spread` de 0 à 15, `shoulders` de -10 à 10, `forward` de -10 à 10 |  | Correction des bras montrée sur les clips, en degrés. Prépare un changement, que l'utilisateur peut enregistrer. |

## Onglet `export`

| Nom | Valeur | Demande | Ce que c'est |
| --- | --- | --- | --- |
| `floor` | `true`, `false` |  | Montre le sol. |
