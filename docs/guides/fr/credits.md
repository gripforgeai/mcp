# Lire et gérer ce qui paie une génération

[Recettes](README.md)

[English version](../en/credits.md)

Généré depuis le contrat par `npm run gen` : [ne pas modifier](../README.md). Un agent lit cette page avec `doc_get` : son `doc_id` est `mcp/guides/credits`.

Dire ce qui paie, prévenir quand l'usage de la semaine s'épuise, changer ce qui paie d'abord sur demande seulement.

> **Prévu.** Pas encore disponible : `account_update`. Une étape qui en appelle un ne se fait qu'une fois l'outil dans votre liste.

Trois réserves peuvent payer une génération : l'usage de la semaine de l'abonnement, les créations incluses, et les crédits achetés. Le serveur choisit, dans l'ordre que le compte a réglé. Un agent n'achète jamais rien et ne demande aucun devis : `generation_start` dit lui-même quand un coût est à confirmer.

## Étapes

1. Lire le compte. `credits.pays` est la première réserve qui n'est pas vide, `spend_first` l'ordre, `usage_percent` la part de l'usage de la semaine déjà consommée, `units` les créations incluses restantes, `balance` les crédits achetés quand le compte les montre. `blocked_reason` dit pourquoi un compte ne peut que lire.

   ```json
   {
     "tool": "account_get",
     "arguments": {}
   }
   ```

2. Le dire avec les mots du compte. L'usage de la semaine est un pourcentage, jamais un nombre de crédits. Les créations incluses se disent « reste X sur Y ». L'usage repart de zéro à `week_ends_at`.

3. Lancer les générations comme le dit `mcp/guides/generate` : tant que l'usage de la semaine paie, ne rien demander ; si des crédits ou une création incluse paieraient, la réponse annonce le coût et attend un oui.

4. Quand une réponse porte l'avertissement `credits.quota_near`, dire à l'utilisateur le pourcentage consommé. Rien n'est bloqué : une fois épuisé, les autres réserves paient, et chaque lancement attend alors son oui.

5. **Seulement après un oui clair de l'utilisateur, pour cette action précise.** Changer ce qui paie d'abord, ou la part de l'usage à partir de laquelle l'avertissement est donné (`alert_percent`), seulement quand l'utilisateur le demande explicitement. Jamais pour contourner une réserve vide. Cela vaut pour tout le compte, dans chaque espace ; une génération déjà lancée garde son réglage. Rien n'est acheté ni débité.

   ```json
   {
     "tool": "account_update",
     "arguments": {
       "spend_first": "credits"
     }
   }
   ```

## Ce qui reste sur le site

Acheter des crédits, prendre ou changer un abonnement et payer se font par l'utilisateur, sur le site : lui donner `buy_url`. Quand rien ne peut payer, la réponse est `credits.cannot_pay` : rien n'a été lancé, donner à l'utilisateur le message et son lien.
