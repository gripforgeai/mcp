# element_list

[Référence des outils](README.md) / [Mes assets et communauté](assets.md)

**Lister les éléments d'un modèle**

Éléments d'un modèle 3D ou d'une animation : clips, squelette et os, matériaux et leurs cartes, niveaux de LOD, prise en main, formes du visage. asset_get liste ses fichiers, cet outil ce que contient le GLB principal. Exporter : clip_extract, material_extract. Importer : clip_add, material_update. Recette : doc_get mcp/guides/elements.

|  |  |
| --- | --- |
| Lieu d'exécution | Chez GripForge |
| Portée de la clé | `read` |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Lit seulement |
| Depuis la version | 1.0.0 |
| Page du site | Studio Modèle 3D, Studio Animation |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | oui | Modèle 3D ou animation de l'espace de cette clé, lu dans asset_search. |
| `version` | `integer` | non | Version lue. Absent : la version courante. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `asset` | `object` | oui |  |
| `asset.asset_id` | `string` | oui |  |
| `asset.version` | `integer \| null` | non |  |
| `asset.name` | `string` | oui |  |
| `asset.category` | `string` | oui | 3d, texture, sky, hud, animation… |
| `asset.studio_url` | `string \| null` | non |  |
| `asset.proposal` | `boolean` | non | Vrai pour une image générée qui n'est pas encore gardée. |
| `clips` | `object[]` | oui |  |
| `clips[].name` | `string` | oui |  |
| `clips[].duration_s` | `number` | oui |  |
| `clips[].loop` | `boolean` | oui |  |
| `clips[].root_motion` | `boolean` | oui | true : le corps avance, il ne reste pas sur place. |
| `clips[].kind` | `string \| null` | oui | idle, walk, run, attack, hit, death, jump, reload, crouch… Null : non reconnu. |
| `skeleton` | `object \| null` | oui | Null sans os. bones : les noms GripForge posés à l'import (biped-gripforge-v1 pour un humanoïde) ; un rig custom garde les siens. |
| `skeleton.rig` | `string \| null` | oui | humanoid, quadruped, bird ou custom. Null : inconnu. |
| `skeleton.bones` | `string[]` | oui |  |
| `materials` | `object[]` | oui |  |
| `materials[].index` | `integer` | oui | Son rang dans le fichier : il désigne un seul matériau, même sans nom. |
| `materials[].name` | `string \| null` | oui | Null : il n'a pas de nom. Deux matériaux peuvent porter le même. |
| `materials[].maps` | `string[]` | oui | Images qu'il porte : color, normal, orm, occlusion, emissive… Vide : une couleur unie. |
| `lods` | `object[]` | oui | Niveaux de détail du fichier, 0 d'abord. Vide : aucun. |
| `lods[].level` | `integer` | oui |  |
| `lods[].triangles` | `integer` | oui |  |
| `grip` | `boolean` | oui | true : le fichier dit où une main le tient. |
| `face_shapes` | `integer` | oui | Nombre de formes du visage. 0 : aucun visage à animer. |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `asset.not_found` | Cet asset n'existe pas dans l'espace de cette clé. Lire son asset_id avec asset_search, puis rappeler. |
| `asset.version_not_found` | Cette version n'existe pas, ou n'est plus publiée. Lire les versions avec asset_get, ou un community_id actuel avec asset_search. |
| `asset.version_not_ready` | Cette version est encore en préparation, ou sa préparation a échoué. Lire son état avec asset_get, puis utiliser une version prête. |
| `asset.element_source` | Rien n'a été créé : un asset donné n'est pas du genre que cet outil prend, son fichier ne se lit pas, ou les fichiers pèsent ensemble plus de 256 Mio : le message le dit alors, et seul le studio (studio_open) peut le faire. asset_id est un modèle 3D, ou une animation quand l'outil le dit ; from_asset_id est une animation pour clip_add, une texture pour material_update, de cet espace et avec une version prête. Un fichier du poste devient d'abord un asset par asset_upload, un asset de la communauté par asset_add. |
| `auth.scope` | Cette clé n'a pas la portée « {scope} ». Demander à l'utilisateur de créer une clé qui l'a dans https://gripforge.ai/fr/account/api-keys/. |
| `http.forbidden` | Le compte de l'utilisateur n'a pas le droit de faire cela dans cet espace, et une autre clé n'y changerait rien. Lui dire de demander à une personne qui gère l'espace. |
| `rate.limited` | Attendre {retry_after_s} secondes, puis rappeler avec les mêmes arguments. |
| `tool.unavailable` | Le dire à l'utilisateur et réessayer plus tard. Si l'appel lance, envoie ou change quelque chose, regarder d'abord avec job_list ou asset_get : il a pu aboutir. Pour relancer une génération, garder la même idempotency_key. |

## Exemples

### Un modèle riggé et ce qu'il contient

Appel :

```json
{
  "name": "element_list",
  "arguments": {
    "asset_id": "$fixture.rigged3d"
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$fixture.rigged3d",
    "version": "$any",
    "name": "$any",
    "category": "3d",
    "studio_url": "$any",
    "proposal": false
  },
  "clips": [
    {
      "name": "walk",
      "duration_s": "$any",
      "loop": true,
      "root_motion": "$any",
      "kind": "walk"
    },
    {
      "name": "run",
      "duration_s": "$any",
      "loop": "$any",
      "root_motion": "$any",
      "kind": "run"
    }
  ],
  "skeleton": {
    "rig": "humanoid",
    "bones": "$any"
  },
  "materials": [
    {
      "index": 0,
      "name": "$any",
      "maps": "$any"
    }
  ],
  "lods": "$any",
  "grip": "$any",
  "face_shapes": "$any",
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.

### Un modèle sans squelette ni clip

Appel :

```json
{
  "name": "element_list",
  "arguments": {
    "asset_id": "$fixture.asset3d",
    "version": 1
  }
}
```

Résultat :

```json
{
  "asset": {
    "asset_id": "$fixture.asset3d",
    "version": 1,
    "name": "$any",
    "category": "3d",
    "studio_url": "$any",
    "proposal": false
  },
  "clips": [],
  "skeleton": null,
  "materials": "$any",
  "lods": [],
  "grip": false,
  "face_shapes": 0,
  "warnings": []
}
```

`$fixture.…` remplace une valeur à vous, comme un identifiant. `$any` remplace n'importe quelle valeur.
