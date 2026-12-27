# Recettes

[English version](../en/README.md)

Généré depuis le contrat par `npm run gen` : [ne pas modifier](../README.md).

Un agent lit cette page avec `doc_get` : son `doc_id` est `guides`.

Une recette par tâche qui demande plusieurs outils : les appels dans l'ordre, quoi demander à l'utilisateur et quand. Lire celle de la tâche avant le premier appel. La description d'un outil dit ce qu'il fait ; une recette dit comment les outils s'enchaînent.

| Recette | `doc_id` | Usage |
| --- | --- | --- |
| [Lire et gérer ce qui paie une génération](credits.md) | `guide-credits` | Dire ce qui paie, prévenir quand l'usage de la semaine s'épuise, changer ce qui paie d'abord sur demande seulement. |
| [Importer et exporter les animations et textures d'un modèle 3D](elements.md) | `guide-elements` | Lire ce que contient un modèle 3D, exporter des clips ou un matériau, y ajouter une animation ou une texture. |
| [Exporter les fichiers d'un asset](export.md) | `guide-export` | Enregistrer les fichiers d'une version ou obtenir leurs adresses ; textures allégées ; éléments d'un pack. |
| [Générer un asset](generate.md) | `guide-generate` | Choisir un générateur, lire ses paramètres, le lancer ; confirmer un coût si l'usage de la semaine ne paie pas. |
| [Importer un fichier](import.md) | `guide-import` | Analyser les fichiers, demander d'où ils viennent, puis les importer en nouvel asset ou en nouvelle version. |
| [Ranger des assets en projets et en packs](packs.md) | `guide-packs` | Lister les projets, y ranger des assets, puis créer ou modifier un pack depuis des assets d'un même projet. |
| [Demander à l'utilisateur de montrer un endroit](place.md) | `guide-place` | L'utilisateur désigne un endroit d'une image ou d'un modèle 3D ; job_get le rend en coordonnées et en une phrase. |
| [Publier un asset dans la communauté](publish.md) | `guide-publish` | Dire la version et ses licences, obtenir un oui clair, puis publier ou retirer une version. |
| [Ajouter un squelette à un modèle, puis l'animer](rig.md) | `guide-rig` | Vérifier le type du modèle, lancer le traitement du squelette, accepter la version, puis faire une animation. |
| [Laisser l'utilisateur retoucher un asset dans un studio](studio.md) | `guide-studio` | Ouvrir le studio d'un asset sur le bon onglet, donner le lien, puis lire ce que l'utilisateur a enregistré. |
| [Travailler avec les versions d'un asset](versions.md) | `guide-versions` | Lire une version, la rendre courante si l'utilisateur l'accepte, la noter, supprimer les anciennes en deux temps. |

## Ce qu'un agent ne peut pas faire

- Aucun son n'est généré, et aucun jeu n'est construit ni publié : le dire, et proposer les assets.
- Abonnement, paiement et achat de crédits : sur le site, par l'utilisateur. `account_get` donne le lien dans `buy_url`.
- Connexion, mot de passe, clés API et leurs portées : sur le site, par l'utilisateur.
- Donner un espace à quelqu'un d'autre, ou le quitter : sur le site, par l'utilisateur.
- Supprimer un asset entier : sur le site. `asset_delete` avec la cible `asset` donne le lien.
- Un outil absent de votre liste n'est pas encore servi : le dire plutôt que de le contourner.
