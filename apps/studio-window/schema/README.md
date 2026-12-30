# Schema of the output

`output.schema.json` describes each line written with `--json`: `schema` is `gripforge.studio-window/1`, and `type`
says which line it is. Every test reads the program through it.

A field or a type may be added in version 1: ignore what you do not know. Removing one, or changing what it means,
makes a version 2.

**Français.** `output.schema.json` décrit chaque ligne écrite avec `--json` : `schema` vaut
`gripforge.studio-window/1` et `type` dit de quelle ligne il s'agit. Tous les tests lisent le programme à travers
lui. Un champ ou un type peut s'ajouter en version 1 : ignorer ce qu'on ne connaît pas. En retirer un, ou changer
son sens, fait une version 2.
