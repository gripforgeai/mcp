---
name: gripforge-versions
description: "Read, compare, accept, annotate or delete the versions of a GripForge asset. Use after a process, an import or a studio session added a version, when the user asks for the latest result, wants to go back to an earlier version, or wants to clean old versions."
---

# Work with the versions of an asset

Read a version, make it the current one once the user accepts it, note it, delete old ones in two steps.

> **Planned.** Not available yet: `asset_delete`. A step that calls one of them can only be done once the tool is in your list.

A process, an import or a studio session adds a version to an asset. That version never becomes the current one by itself: the user decides. Until then `asset_get` and `asset_download` still give the current one, unless they get the number of the new one.

## Steps

1. List the versions: `versions` gives the latest first, each with `version`, `version_id`, `status`, `is_current`, `is_published`, `notes` and `used_by`.

   ```json
   {
     "tool": "asset_get",
     "arguments": {
       "asset_id": "$fixture.asset"
     }
   }
   ```

2. Read the new version by its number, from the job that made it or from that list: `files` are then those of that version. An answer may carry the warning `asset.version_not_current`: it says the same thing, and blocks nothing.

   ```json
   {
     "tool": "asset_get",
     "arguments": {
       "asset_id": "$fixture.asset",
       "version": 3
     }
   }
   ```

3. **Only after a clear yes from the user, for this exact action.** Show it to the user, then ask whether it replaces the current one. Make it current only when they accept. It must be `ready`.

   ```json
   {
     "tool": "asset_update",
     "arguments": {
       "asset_id": "$fixture.asset",
       "current_version": 3
     }
   }
   ```

4. Write what a version changes in its note.

   ```json
   {
     "tool": "asset_update",
     "arguments": {
       "asset_id": "$fixture.asset",
       "notes": "Shorter blade",
       "notes_version": 3
     }
   }
   ```

5. Before the next process: it starts from the latest ready version, even one that the user refused. To start from another one, give its `version_id` as `versionId` in the `params` of `generation_start`, or warn the user first.

6. Delete old versions, first step: without `confirm` nothing is deleted. The answer lists what would go (`removed`), what stays and why (`kept`), what will no longer be possible (`lost`) and the space freed.

   ```json
   {
     "tool": "asset_delete",
     "arguments": {
       "asset_id": "$fixture.asset",
       "target": "old_versions",
       "keep_last": 2
     }
   }
   ```

7. **Only after a clear yes from the user, for this exact action.** Show that list to the user. Then call again with the same arguments and the `confirm` of that answer. If anything changed since, nothing is deleted and the answer says so.

   ```json
   {
     "tool": "asset_delete",
     "arguments": {
       "asset_id": "$fixture.asset",
       "target": "old_versions",
       "keep_last": 2,
       "confirm": "$fixture.confirm"
     }
   }
   ```

`$fixture.…` stands for a value read in an answer before, such as an identifier, or given by the user: never a value to guess.

## What can be deleted

| `target` | What it deletes |
| --- | --- |
| `version` | One version, by its number |
| `old_versions` | Several: all but the latest `keep_last`, or those whose number is lower than `before` |
| `original` | Only the original file of a version: the version stays |
| `asset` | Nothing: the answer gives the link of the site, where the user deletes a whole asset |

The current version, a published one, one that a pack or a HUD uses and one being processed are never deleted: they come back in `kept`. The key needs the scope `delete`, which a key only has when its owner ticked it: without it the answer is `auth.scope`, and keys are managed on the site, by the user.

The server holds the latest version of this text: read it with `doc_get`, `doc_id` `mcp/guides/versions`, when a tool answers something this text does not expect. No price is written here: the answers tell what a start costs.
