# skills

One folder per skill, each with a `SKILL.md` written by `npm run gen`: its name and its description, which says when an agent
should load it, then the English text of a recipe. `gripforge` is the skill of entry: what the server says at connection,
the list of the recipes, and what an agent cannot do. The others copy one recipe each. To change a skill, change its recipe in
[contract/guides](../../contract/guides/README.md), then run `npm run gen`.

**Français.** Un dossier par skill, chacun avec un `SKILL.md` écrit par `npm run gen` : son nom et sa description, qui dit
quand un agent doit le charger, puis le texte anglais d'une recette. `gripforge` est le skill d'entrée : ce que le serveur dit
à la connexion, la liste des recettes, et ce qu'un agent ne peut pas faire. Les autres recopient chacun une recette. Pour
changer un skill, changer sa recette dans [contract/guides](../../contract/guides/README.md), puis lancer `npm run gen`.
