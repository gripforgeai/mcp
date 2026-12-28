---
name: gripforge-export
description: "Export or download GripForge assets: the files of a version, a model with lighter textures, the items of a pack, a published asset of the community. Use when the user asks to download, export, save or get the files of an asset into a folder or a game project."
---

# Export the files of an asset

Save the files of a version or get their addresses; lighter textures; the items of a pack.

Get the files of an asset out of GripForge. With the local program, `asset_download` saves them in a folder of the computer and checks each one. Connected to the hosted server alone, `asset_get` gives a temporary address for each file.

## Steps

1. Find the asset.

   ```json
   {
     "tool": "asset_search",
     "arguments": {
       "query": "stone well"
     }
   }
   ```

2. List its files: those of the current version, or of `version`. Each one has a `role`: `main` is the asset itself, `compiled` a HUD as the game takes it, the others are the original, previews, textures, LOD. A version that a process just made is not the current one: give its number.

   ```json
   {
     "tool": "asset_get",
     "arguments": {
       "asset_id": "$fixture.asset"
     }
   }
   ```

3. Save them in a folder that exists. `roles` keeps only some files; left out, every file. A file that is already there is never replaced: `overwrite` only with the agreement of the user.

   ```json
   {
     "tool": "asset_download",
     "arguments": {
       "asset_id": "$fixture.asset",
       "folder": "/projects/castle/assets",
       "roles": [
         "main"
       ]
     }
   }
   ```

4. For a model with lighter textures (KTX2), ask for the compressed copy. The textures of a model are kept uncompressed, which is what `normal` gives. While the copy is being prepared the answer says so: do what `how_to_fix` says, nothing has to be started again.

   ```json
   {
     "tool": "asset_download",
     "arguments": {
       "asset_id": "$fixture.asset",
       "folder": "/projects/castle/assets",
       "roles": [
         "main"
       ],
       "textures": "compressed"
     }
   }
   ```

5. Without the local program: ask for addresses. Each `url` works until `url_expires_at`; send no key to it. Each address counts as a download: choose with `roles`.

   ```json
   {
     "tool": "asset_get",
     "arguments": {
       "asset_id": "$fixture.asset",
       "download_urls": true,
       "roles": [
         "main"
       ]
     }
   }
   ```

`$fixture.…` stands for a value read in an answer before, such as an identifier, or given by the user: never a value to guess.

## A pack

`asset_get` on a pack lists `pack_items`: each item with its asset, the version that the pack shows and its licenses. Export the items one by one, each with its `asset_id` and that `version`. An item of another space has no `asset_id`: give its `community_id` alone, without `version`, since it already names one version.

## A published asset

`asset_search` with `scope: "community"` finds published assets. `asset_get` and `asset_download` read one with `community_id`. Tell the user its licenses before it goes into a game. To change it, copy it first with `asset_add`.

## Only a part of a model

The clips, the materials, the skeleton and the LOD levels of a 3D model are inside its main GLB file: they come with it. To export one animation or one material alone: `mcp/guides/elements`.

The server holds the latest version of this text: read it with `doc_get`, `doc_id` `mcp/guides/export`, when a tool answers something this text does not expect. No price is written here: the answers tell what a start costs.
