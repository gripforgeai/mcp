# Tests of the studio window

- `command_line.rs`: the program from the outside, without a window.
- `download.rs`: the installation of the shared browser, from a server of this computer, with a tiny archive.
- `doctor.rs`: `doctor --probe` while the shared browser is being removed. Alone in its file, for its locks.
- `window.rs`: the window, with the [fake browser](../examples/README.md).
- `real_browser.rs`: a real Chrome on a page of this computer that tries to get out. It opens a window, so it only
  runs when asked:

```sh
cargo test --test real_browser -- --ignored --nocapture --test-threads=1
```

`STUDIO_WINDOW_GPU=nvidia` in front of it draws on the NVIDIA card. When the page never loads, or stops on
the way, the test prints the names of the messages exchanged with the browser and their time, never what they hold. The program only writes them in a development build, in
the file named by `STUDIO_WINDOW_TRACE`.

Nothing leaves the computer, and no browser is downloaded. What is shared is in [support/](support/README.md).

**Français.** `command_line.rs` teste le programme de l'extérieur, sans fenêtre ; `download.rs`, l'installation du
navigateur partagé, depuis un serveur de ce poste et avec une archive minuscule ; `doctor.rs`, seul dans son
fichier à cause de ses verrous, `doctor --probe` pendant que le navigateur partagé est retiré ; `window.rs`, la fenêtre, avec le
[faux navigateur](../examples/README.md) ; `real_browser.rs`, un vrai Chrome sur une page de ce poste qui essaie de
sortir. Ce dernier ouvre une fenêtre : il ne tourne que sur demande, avec la commande ci-dessus,
précédée de `STUDIO_WINDOW_GPU=nvidia` pour dessiner avec la carte NVIDIA. Si la page ne se charge pas, ou s'arrête en route, il montre le nom
et l'heure des messages échangés avec le navigateur, jamais leur contenu ; le programme ne les écrit qu'en compilation de
développement, dans le fichier que nomme `STUDIO_WINDOW_TRACE`. Rien ne sort du
poste, et aucun navigateur n'est téléchargé.
