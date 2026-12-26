# Third-party software in the explorer

The explorer shows the list of the tools and their forms with **mcp-inspector-web**, version 0.1.4, under the MIT licence;
its author is named in the licence below. It is not modified. `npm ci` installs it in this folder only, at the exact version and with the hash of
`package-lock.json`; [build.mjs](build.mjs) then checks its files against [vendor.json](vendor.json) and writes them in
the page of the closed frame. Its licence and the licences of the packages it bundles are written next to the built page,
in `licences/`.

**Français.** L'explorateur montre la liste des outils et leurs formulaires avec **mcp-inspector-web**, version 0.1.4,
sous licence MIT ; son auteur est nommé dans la licence ci-dessous. Il n'est pas modifié. `npm ci` l'installe dans ce seul dossier, à la version exacte et
avec l'empreinte de `package-lock.json` ; [build.mjs](build.mjs) contrôle ensuite ses fichiers contre
[vendor.json](vendor.json) et les écrit dans la page du cadre fermé. Sa licence et celles des paquets qu'il embarque sont
écrites à côté de la page construite, dans `licences/`.

## Licence of mcp-inspector-web

```text
MIT License

Copyright (c) 2026 Jemin Huh

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
