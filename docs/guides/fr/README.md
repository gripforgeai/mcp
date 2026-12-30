# Recettes

[English version](../en/README.md)

Généré depuis le contrat par `npm run gen` : [ne pas modifier](../README.md). Un agent lit cette page avec `doc_get` : son `doc_id` est `mcp/guides`.

Une recette par tâche qui demande plusieurs outils : les appels dans l'ordre, quoi demander à l'utilisateur et quand. Lire celle de la tâche avant le premier appel, avec `doc_get` : son `doc_id` est `mcp/guides/<id>`, et ses étapes sont la section `steps`. La description d'un outil dit ce qu'il fait ; une recette dit comment les outils s'enchaînent.

| Recette | `doc_id` | Usage |
| --- | --- | --- |
| [Lire et gérer ce qui paie une génération](credits.md) | `mcp/guides/credits` | Dire ce qui paie, prévenir quand l'usage de la semaine s'épuise, changer ce qui paie d'abord sur demande seulement. |
| [Importer et exporter les animations et textures d'un modèle 3D](elements.md) | `mcp/guides/elements` | Lire ce que contient un modèle 3D, exporter des clips ou un matériau, y ajouter une animation ou une texture. |
| [Exporter les fichiers d'un asset](export.md) | `mcp/guides/export` | Enregistrer les fichiers d'une version ou obtenir leurs adresses ; textures allégées ; éléments d'un pack. |
| [Créer un jeu en local](game.md) | `mcp/guides/game` | Préparer le plan d'un jeu, installer le SDK, créer le projet de base, suivre le plan, vérifier et jouer sur ce poste. |
| [Générer un asset](generate.md) | `mcp/guides/generate` | Choisir un générateur, lire ses paramètres, le lancer ; confirmer un coût si l'usage de la semaine ne paie pas. |
| [Importer un fichier](import.md) | `mcp/guides/import` | Analyser les fichiers, demander d'où ils viennent, puis les importer en nouvel asset ou en nouvelle version. |
| [Ranger des assets en projets et en packs](packs.md) | `mcp/guides/packs` | Lister les projets, y ranger des assets, puis créer ou modifier un pack depuis des assets d'un même projet. |
| [Demander à l'utilisateur de montrer un endroit](place.md) | `mcp/guides/place` | L'utilisateur désigne un endroit d'une image ou d'un modèle 3D ; job_get le rend en coordonnées et en une phrase. |
| [Publier un asset dans la communauté](publish.md) | `mcp/guides/publish` | Faire choisir les licences à l'utilisateur, obtenir un oui clair, puis publier ou retirer une version. |
| [Ajouter un squelette à un modèle, puis l'animer](rig.md) | `mcp/guides/rig` | Vérifier le type du modèle, lancer le traitement du squelette, accepter la version, puis faire une animation. |
| [Laisser l'utilisateur retoucher un asset dans un studio](studio.md) | `mcp/guides/studio` | Ouvrir le studio d'un asset sur le bon onglet, donner le lien, puis lire ce que l'utilisateur a enregistré. |
| [Gérer l'équipe d'un espace](team.md) | `mcp/guides/team` | Lire l'équipe, puis inviter, changer un rôle ou retirer quelqu'un : un aperçu d'abord, puis un oui clair à chaque fois. |
| [Travailler avec les versions d'un asset](versions.md) | `mcp/guides/versions` | Lire une version, la rendre courante si l'utilisateur l'accepte, la noter, supprimer les anciennes en deux temps. |

## Ce qu'un agent ne peut pas faire

- Aucun son n'est généré : le dire, et proposer les assets.
- Aucun jeu n'est publié tant que `game_publish` n'est pas dans votre liste : le dire. Un jeu se fait sur le poste de l'utilisateur, avec le programme local et les gamekits de GripForge : `mcp/guides/game`. En coder un en Godot, Unreal ou Unity arrive très prochainement : le dire avant de commencer.
- Abonnement, paiement et achat de crédits : sur le site, par l'utilisateur. `account_get` donne le lien dans `buy_url`.
- Connexion, mot de passe, clés API et leurs portées : sur le site, par l'utilisateur.
- Donner un espace à quelqu'un d'autre, ou le quitter : sur le site, par l'utilisateur.
- Supprimer un asset entier : sur le site. `asset_delete` avec la cible `asset` donne le lien.
- Un outil absent de votre liste n'est pas encore servi : le dire plutôt que de le contourner.
