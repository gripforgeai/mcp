# Republier un outil depuis un JSON Schema reçu

[English version](received-schemas.md)

Le paquet local ne déclare pas les outils que GripForge héberge : il lit leur liste et la republie. Leurs
schémas sont alors du JSON reçu à l'exécution, alors que les guides du SDK TypeScript officiel déclarent un
outil avec un schéma Zod écrit dans le code. Le SDK sait-il le faire ?

**Oui, de deux façons.** Essai du 2026-12-22 avec `@modelcontextprotocol/server` et
`@modelcontextprotocol/client` 2.6.0, et des clients des révisions 2025-11-25 et 2026-07-28. L'essai est un
test : [test/protocol](../../test/protocol/README.md) exécute le code ci-dessous à chaque changement.

## 1. Le serveur bas niveau

`Server` nous laisse `tools/list` et `tools/call`. La liste est une donnée, renvoyée telle quelle.

```js
function lowLevelRelay(tools, upstream) {
  const server = new Server({ name: 'relay', version: '1.0.0' }, { capabilities: { tools: {} } })
  server.setRequestHandler('tools/list', () => ({ tools }))
  server.setRequestHandler('tools/call', ({ params }) =>
    upstream.callTool({ name: params.name, arguments: params.arguments })
  )
  return server
}
```

## 2. L'enveloppe

`fromJsonSchema`, fournie par le SDK, enveloppe un JSON Schema en Standard Schema, que `registerTool`
accepte. Il n'y a pas d'enveloppe à écrire.

```js
function wrappingRelay(tools, upstream) {
  const server = new McpServer({ name: 'relay', version: '1.0.0' })
  for (const { name, inputSchema, outputSchema, ...rest } of tools) {
    const schemas = {
      inputSchema: fromJsonSchema(inputSchema),
      outputSchema: fromJsonSchema(outputSchema)
    }
    server.registerTool(name, { ...rest, ...schemas }, (input) =>
      upstream.callTool({ name, arguments: input })
    )
  }
  return server
}
```

## Ce qui change

| Cas                                                     | Serveur bas niveau                     | Enveloppe                                                       |
| ------------------------------------------------------- | -------------------------------------- | --------------------------------------------------------------- |
| Liste et schémas vus par le client                      | identiques à ceux reçus                | identiques à ceux reçus                                         |
| Résultat d'un appel valide                              | identique à celui reçu                 | identique à celui reçu                                          |
| Arguments faux                                          | le serveur hébergé répond              | arrêtés par le SDK, avec un simple texte                        |
| Forme d'erreur du contrat quand les arguments sont faux | gardée : `validation.failed`, `fields` | perdue                                                          |
| Un schéma que le SDK ne sait pas compiler               | passe                                  | l'enregistrement échoue, et aucun outil de la liste n'est servi |

## Choix

**Le paquet local utilise le serveur bas niveau**, dans [packages/mcp](../../packages/mcp/src/proxy/README.md).
Aucun outil hébergé n'est à lui : il n'a pas à juger leurs arguments. Le serveur qui porte l'outil le fait, une
seule fois, et sa réponse dit comment corriger l'appel. Un schéma écrit pour un validateur plus récent ne doit
pas non plus faire tomber les autres outils.

Le même raisonnement vaut pour tout serveur qui doit répondre à des arguments faux dans la forme d'erreur du
contrat : `McpServer` valide avant notre code, et rédige l'erreur lui-même.

## À savoir

- Les types du SDK marquent `Server` comme déprécié au profit de `McpServer`, « seulement pour les usages
  avancés ». Son [guide](https://ts.sdk.modelcontextprotocol.io/v2/advanced/low-level-server.html) donne cet
  usage en exemple : une passerelle, ou des outils venus d'ailleurs. Le même objet est aussi `mcpServer.server`.
- Avec le serveur bas niveau, rien ne valide les arguments d'un outil que le paquet exécute lui-même. Ses
  propres outils doivent être validés par notre code, contre leur schéma du contrat.
- Un client du SDK retire les clés d'un outil qu'il ne connaît pas. Une nouvelle clé du protocole ne passe
  qu'une fois le SDK mis à jour.
- Ce client vérifie aussi chaque `structuredContent` contre l'`outputSchema`, dès qu'il a la liste. Une
  réponse hébergée qui ne suit pas son propre schéma fait échouer l'appel relayé. Le paquet local lit la liste
  avec `cacheMode: 'bypass'`, ce qui laisse cette vérification au client de l'agent.
