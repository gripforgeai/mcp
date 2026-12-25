# Tests of the checks

One file per check, one for `bundle` and one for `zip`, whose program is started in
[protocol/](../protocol/README.md). `rust-licences` gathers the licences of a Rust program. Every rule has a case that must be refused, and the lawful cases
next to it.

Forbidden values are assembled at run time (`join('gf', '_', …)`): written in full, they would trip the
guard on this very folder.

**Français.** Un fichier par contrôle, un pour `bundle` et un pour `zip`, dont le programme est lancé dans
[protocol/](../protocol/README.md). `rust-licences` rassemble les licences d'un programme Rust. Chaque règle a un cas refusé et, à côté, les cas
permis. Les valeurs interdites sont assemblées à l'exécution : écrites en entier, elles déclencheraient la
garde sur ce dossier même.
