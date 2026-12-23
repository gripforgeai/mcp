# @gripforgeai/mcp

The program that connects an AI agent to [GripForge](https://gripforge.ai) over the Model Context Protocol
(MCP). The agent starts it on your computer and talks to it through its standard input and output; the program
passes the calls on to the server of GripForge. It also sends a file or saves an asset when the agent asks for it:
see [your files](#your-files).

> **Not published, and not useful yet.** The version on npm (0.1.x) is the previous client: this page does not
> describe it. The tools of the next version are only planned: this program works, but GripForge does not serve
> them yet, so the list of its own is empty. What it lists with a key depends on the server.

## Try it from the source

You need Node.js 22.13 or later.

```sh
npm ci
npm run build
```

Then give your agent the command `node <repository>/packages/mcp/bin/gripforge-mcp.js`. With Claude Code:

```sh
claude mcp add gripforge -e GRIPFORGE_API_KEY=<your key> -- node <repository>/packages/mcp/bin/gripforge-mcp.js
```

With a client that reads a JSON file:

```json
{
  "mcpServers": {
    "gripforge": {
      "command": "node",
      "args": ["<repository>/packages/mcp/bin/gripforge-mcp.js"],
      "env": { "GRIPFORGE_API_KEY": "<your key>" }
    }
  }
}
```

Once this version is published, `npx -y @gripforgeai/mcp` will replace that command.

## Settings

Two environment variables, and nothing else: no file is read, and there is no option on the command line.

| Variable            | Role                                                                                                                                                                                                                                            |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GRIPFORGE_API_KEY` | Your key. Without it, the tools are listed, and each call answers `auth.missing` with what to do.                                                                                                                                               |
| `GRIPFORGE_API_URL` | Another server than `https://gripforge.ai/mcp`. The address must start with `https://`, except on your own computer, and hold no user name, `?` or `#`. Without a path, `/mcp` is added. Your key is sent there: only set an address you trust. |

## Your key

It is sent in the `Authorization` header, to the server above and to nothing else: a redirect to another server
is not followed. It is never written in a message of the program, and it is replaced by `[key]` if the server
quotes it.

## Your files

Two tools work on your computer. Like the others, they are only planned, and not listed yet.

- `asset_upload` sends **the file that the agent names**, and only a model, a texture, an image, a sound or a `.zip`
  archive: a file with another extension is never sent, nor is what a link leads to. An archive is sent without being
  opened: know what is inside.
- `asset_download` writes **in the folder that the agent names**, never outside it. A file of the same name is
  replaced only when the agent says so, and it is told to ask you first.

The bytes go straight to the storage, at the temporary addresses that GripForge gives. Your key is not sent there.

## When something goes wrong

An error has a stable `code`, a `message`, and `how_to_fix`, which the agent can follow.

- **GripForge does not answer** (`service.no_answer`): the connection is given up after 10 seconds, a call after 45. A call is never sent twice by the program, because the first one may have worked.
- **A file does not go through** (`transfer.failed`): each part is tried three times. While the program runs, calling again with the same file only sends what is missing.
- **The list cannot be read**: the program shows the one it carries, and says so on its standard error.
- **The program stops at once**: `GRIPFORGE_API_URL` is not usable. The reason is on its standard error.

## For contributors

`npm run build` writes `bin/`, the only folder npm would receive: the program in one file, and the
[manifest](../../generated/README.md). The [core](../core/README.md) and [contract](../contract/README.md)
packages are not on npm, so their code is put in that file; the official MCP SDK stays an ordinary dependency.
`npm run zip` writes another output, in `dist/zip/`: a [ZIP](zip/README.md) with every dependency inside.
`tools/pack-files.json` lists what may be published. The package is marked `private`, so that it cannot be.

## Français

Le programme qui relie un agent IA à [GripForge](https://gripforge.ai) par le protocole MCP. L'agent le lance
sur votre ordinateur et lui parle par l'entrée et la sortie standard ; le programme transmet les appels au
serveur de GripForge. Il envoie aussi un fichier ou enregistre un asset quand l'agent le demande : voir plus bas.

> **Ni publié, ni utile pour l'instant.** La version sur npm (0.1.x) est l'ancien client : cette page ne la
> décrit pas. Les outils de la prochaine version sont seulement prévus : ce programme marche, mais GripForge ne
> les sert pas encore, donc sa propre liste est vide. Ce qu'il liste avec une clé dépend du serveur.

**L'essayer depuis les sources.** Il faut Node.js 22.13 ou plus récent. Lancer `npm ci` puis `npm run build`, et
donner à l'agent la commande `node <dépôt>/packages/mcp/bin/gripforge-mcp.js` : voir les deux exemples plus haut.
Une fois cette version publiée, `npx -y @gripforgeai/mcp` remplacera cette commande.

**Réglages.** Deux variables d'environnement, et rien d'autre : aucun fichier lu, aucune option de ligne de
commande.

- `GRIPFORGE_API_KEY` : votre clé. Sans elle, les outils sont listés, et chaque appel répond `auth.missing` avec
  ce qu'il faut faire.
- `GRIPFORGE_API_URL` : un autre serveur que `https://gripforge.ai/mcp`. L'adresse commence par `https://`, sauf
  sur votre propre ordinateur, et ne contient ni nom d'utilisateur, ni `?`, ni `#`. Sans chemin, `/mcp` est
  ajouté. Votre clé y est envoyée : n'y mettre qu'une adresse de confiance.

**Votre clé.** Elle part dans l'en-tête `Authorization`, vers ce serveur et rien d'autre : une redirection vers
un autre serveur n'est pas suivie. Elle n'est jamais écrite dans un message du programme, et elle est remplacée
par `[key]` si le serveur la cite.

**Vos fichiers.** Deux outils travaillent sur votre ordinateur. Comme les autres, ils sont seulement prévus, et pas
encore listés.

- `asset_upload` envoie **le fichier que l'agent nomme**, et seulement un modèle, une texture, une image, un son ou une
  archive `.zip` : un fichier d'une autre extension ne part jamais, ni ce que vise un lien. Une archive part sans être
  ouverte : sachez ce qu'elle contient.
- `asset_download` écrit **dans le dossier que l'agent nomme**, jamais en dehors. Un fichier du même nom n'est remplacé
  que si l'agent le demande, et il lui est dit d'obtenir d'abord votre accord.

Les octets vont droit au stockage, aux adresses temporaires que donne GripForge. Votre clé n'y est pas envoyée.

**En cas de problème.** Une erreur a un `code` stable, un `message`, et `how_to_fix`, que l'agent peut suivre.

- **GripForge ne répond pas** (`service.no_answer`) : la connexion est abandonnée après 10 secondes, un appel
  après 45. Le programme n'envoie jamais un appel deux fois, car le premier a pu aboutir.
- **Un fichier ne passe pas** (`transfer.failed`) : chaque partie est essayée trois fois. Tant que le programme tourne,
  rappeler avec le même fichier n'envoie que ce qui manque.
- **La liste ne peut pas être lue** : le programme montre celle qu'il embarque, et le dit sur sa sortie d'erreur.
- **Le programme s'arrête aussitôt** : `GRIPFORGE_API_URL` n'est pas utilisable. La raison est sur sa sortie
  d'erreur.

**Pour contribuer.** `npm run build` écrit `bin/`, le seul dossier que npm recevrait : le programme en un fichier,
et le [manifeste](../../generated/README.md). Les paquets [core](../core/README.md) et
[contract](../contract/README.md) ne sont pas sur npm : leur code est mis dans ce fichier. Le SDK MCP officiel
reste une dépendance ordinaire. `npm run zip` écrit une autre sortie, dans `dist/zip/` : un
[ZIP](zip/README.fr.md) avec toutes les dépendances. `tools/pack-files.json` liste ce qui peut être publié. Le paquet est marqué
`private` pour ne pas pouvoir l'être.
