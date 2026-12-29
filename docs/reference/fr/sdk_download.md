# sdk_download

[Référence des outils](README.md) / [Jeu (utilisateurs avancés)](game.md)

**Installer le SDK de jeux**

Télécharge une version du SDK GripForge, la vérifie et l'installe sur ce poste. Seulement quand l'utilisateur le demande : lui dire la taille et le dossier, lus dans sdk_list. Sans version : la courante. Les versions restent côte à côte, et aucune ne change seule. Tant que status vaut downloading, rappeler après poll_after_s secondes.

|  |  |
| --- | --- |
| Lieu d'exécution | Sur votre machine, dans le paquet npm |
| Portée de la clé | Aucune : marche sans clé |
| Coût | Gratuit |
| Réponse | Tout de suite |
| Effet | Écrit |
| Appelé deux fois avec les mêmes arguments | Même effet qu'une fois |
| Depuis la version | 1.0.0 |
| Besoin auquel il répond | Installer le SDK, puis créer, vérifier et jouer un jeu sur ce poste. |

## Arguments

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `version` | `string` | non | Une version de sdk_list, comme v1.2.0. Une branche, seulement si l'utilisateur la nomme. |

## Résultat

| Nom | Type | Obligatoire | Description |
| --- | --- | --- | --- |
| `version` | `string` | oui |  |
| `status` | `"downloading" \| "installed"` | oui |  |
| `path` | `string` | oui |  |
| `size_bytes` | `integer` | oui |  |
| `received_bytes` | `integer` | oui |  |
| `poll_after_s` | `integer \| null` | oui |  |
| `warnings` | `object[]` | oui | Conseils. Ne bloquent jamais. |
| `warnings[].code` | `string` | oui |  |
| `warnings[].message` | `string` | oui |  |
| `warnings[].how_to_fix` | `string` | oui |  |

## Erreurs

| Code | Que faire |
| --- | --- |
| `validation.failed` | Corriger les arguments listés dans « fields » pour suivre le schéma d'entrée de l'outil, puis le rappeler. |
| `sdk.system_unsupported` | Dire à l'utilisateur qu'aucune version n'existe encore pour ce système. Ne pas chercher un autre moyen : il n'y en a pas. |
| `sdk.channel_unavailable` | Vérifier la connexion de ce poste, puis rappeler plus tard. Les versions déjà installées marchent toujours. |
| `sdk.version_unknown` | Lire les versions avec sdk_list, et laisser l'utilisateur en choisir une. |
| `sdk.disk_space` | Dire à l'utilisateur combien il faut. Il peut libérer de la place, ou régler GRIPFORGE_SDK_DIR sur un dossier d'un autre disque. |
| `sdk.folder_taken` | Donner ce chemin à l'utilisateur. Il peut le déplacer ou le supprimer, puis rappeler sdk_download. Ne pas le supprimer soi-même. |
| `sdk.archive_refused` | Rappeler sdk_download, une seule fois : il repart du début. En cas de nouveau refus, le dire à l'utilisateur et s'arrêter. |
| `transfer.failed` | Le fichier n'a pas servi : aucun asset n'a été créé, et rien n'a été écrit sur le poste. Vérifier la connexion à internet, puis rappeler avec les mêmes arguments. |
| `file.write_failed` | Vérifier qu'il reste de la place sur le disque et que ce dossier est accessible en écriture, ou choisir un autre dossier, puis rappeler. |

## Exemples

### Installer la version courante

Appel :

```json
{
  "name": "sdk_download",
  "arguments": {}
}
```

Résultat :

```json
{
  "version": "v1.2.0",
  "status": "downloading",
  "path": "/data/gripforge/sdk/v1.2.0",
  "size_bytes": 170000000,
  "received_bytes": 92000000,
  "poll_after_s": 5,
  "warnings": []
}
```

### Installer une version précise

Appel :

```json
{
  "name": "sdk_download",
  "arguments": {
    "version": "v1.1.0"
  }
}
```

Résultat :

```json
{
  "version": "v1.1.0",
  "status": "installed",
  "path": "/data/gripforge/sdk/v1.1.0",
  "size_bytes": 168000000,
  "received_bytes": 168000000,
  "poll_after_s": null,
  "warnings": []
}
```
