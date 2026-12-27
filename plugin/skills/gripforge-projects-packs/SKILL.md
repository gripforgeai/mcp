---
name: gripforge-projects-packs
description: "Sort GripForge assets into projects and build packs of assets. Use when the user asks to create a project or a folder of assets, move assets between projects, make a pack, add or remove items of a pack, or delete a project."
---

# Sort assets into projects and packs

List the projects, move assets into one, then create or change a pack from assets of one same project.

> **Planned.** Not available yet: `pack_save`, `project_list`, `project_save`. A step that calls one of them can only be done once the tool is in your list.

> Not available yet, and only named on this page: `project_delete`. No step calls them.

A project is a folder of "My assets": it is not a game. An asset is in one project or in none. A pack is an asset that holds other assets, all of one same project, and no other pack.

## Steps

1. List the projects.

   ```json
   {
     "tool": "project_list",
     "arguments": {}
   }
   ```

2. Create one.

   ```json
   {
     "tool": "project_save",
     "arguments": {
       "name": "Castle"
     }
   }
   ```

3. **Only after a clear yes from the user, for this exact action.** Move assets into it. `moved` says where each one was, to put them back. Before taking assets out of a project, ask the user: a pack can no longer be changed once its items are not all in its project.

   ```json
   {
     "tool": "project_save",
     "arguments": {
       "project_id": "$fixture.project",
       "asset_ids": [
         "$fixture.asset",
         "$fixture.texture"
       ]
     }
   }
   ```

4. List the assets of the project.

   ```json
   {
     "tool": "asset_search",
     "arguments": {
       "project_id": "$fixture.project"
     }
   }
   ```

5. Create a pack: `items` is its whole content, in order. A `version` of `null` follows the latest ready version of the item.

   ```json
   {
     "tool": "pack_save",
     "arguments": {
       "name": "Castle walls",
       "items": [
         {
           "asset_id": "$fixture.asset",
           "version": null
         },
         {
           "asset_id": "$fixture.texture",
           "version": 1
         }
       ]
     }
   }
   ```

6. To change a pack, read it first: `pack_items` is its content and `pack_version_id` what the next call must give back.

   ```json
   {
     "tool": "asset_get",
     "arguments": {
       "asset_id": "$fixture.pack"
     }
   }
   ```

7. Give the whole new list: what is left out leaves the pack. A pack changed since that reading is refused: read it again. The version written is not the current one: `asset_update` makes it so, if the user accepts.

   ```json
   {
     "tool": "pack_save",
     "arguments": {
       "pack_id": "$fixture.pack",
       "base_version_id": "$fixture.packVersion",
       "items": [
         {
           "asset_id": "$fixture.asset",
           "version": null
         }
       ]
     }
   }
   ```

`$fixture.…` stands for a value read in an answer before, such as an identifier, or given by the user: never a value to guess.

## Delete a project

`project_delete` works in two steps. Without `confirm`, nothing is deleted: the answer lists the assets that leave the project and the packs that can no longer be changed. Show it, get a clear yes from the user, then call again with that `confirm`. The assets are never deleted: they stay, in no project.

## Packs and the community

`asset_add` copies a community pack with the assets it holds, in a project of its own. Publishing a pack follows `mcp/guides/publish`: tell the user the items that nobody else will see. Exporting the items of a pack: `mcp/guides/export`.

The server holds the latest version of this text: read it with `doc_get`, `doc_id` `mcp/guides/packs`, when a tool answers something this text does not expect. No price is written here: the answers tell what a start costs.
