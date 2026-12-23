# proxy

Between the agent and the hosted server. No hosted tool is declared or judged here:
`docs/design/received-schemas.md` says why. The tools of [local/](../local/README.md) are added to the list, which then
leaves out the hosted ones they replace (`hides` in the contract). Without a graphical session, the studio tools are left out
too, and a call to one is a call to an unknown tool: see [studio/](../studio/README.md).

| File         | Role                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------ |
| `relay.ts`   | The MCP server the agent talks to. Without a usable key it sends nothing: list of the manifest, error. |
| `hosted.ts`  | The MCP client of the hosted server: one connection, opened by the first request, and its time limits. |
| `failure.ts` | From what went wrong on the way to a code of the contract. It never quotes the text of an exception.   |

An answer of the hosted server goes through as it is, its errors included. For a hosted tool, only three things are made here: a
refusal without a key, a refusal that came before MCP (HTTP 401 and the like), and `service.no_answer`. The answer of
`studio_open` is the one exception: [studio/](../studio/README.md) says where the page was opened.

A refusal before MCP keeps its code, its message and its `how_to_fix`, even when this package does not know the
code: the server may be newer. `service.no_answer` is only for an answer that says nothing usable, or a failure
of the server (HTTP 5xx) that it does not explain: the call may then have worked.

**Français.** Entre l'agent et le serveur hébergé. Aucun outil hébergé n'est déclaré ni jugé ici :
`docs/design/received-schemas.fr.md` dit pourquoi. Les outils de [local/](../local/README.md) sont ajoutés à la liste, qui
laisse alors de côté les outils hébergés qu'ils remplacent (`hides` dans le contrat). Sans session graphique, les outils de studio sont laissés de côté aussi, et en
appeler un, c'est appeler un outil inconnu. `relay.ts` est le serveur MCP auquel
l'agent parle ; sans clé utilisable, il n'envoie rien : liste du manifeste, erreur. `hosted.ts` est le client MCP
du serveur hébergé : une connexion, ouverte par la première demande, et ses délais. `failure.ts` passe de ce qui
a échoué en route à un code du contrat, sans jamais citer le texte d'une exception. Une réponse du serveur
hébergé passe telle quelle, erreurs comprises. Pour un outil hébergé, trois choses seulement sont faites ici : le refus sans clé, le
refus arrivé avant MCP (HTTP 401 et semblables), et `service.no_answer`. Seule exception, la réponse de `studio_open` :
[studio/](../studio/README.md) y dit où la page a été ouverte. Un refus arrivé avant MCP garde son code,
son message et son `how_to_fix`, même si ce paquet ne connaît pas le code : le serveur peut être plus récent.
`service.no_answer` est réservé à une réponse qui ne dit rien d'utilisable, ou à une panne du serveur (HTTP 5xx)
qu'il n'explique pas : l'appel a alors pu aboutir.
