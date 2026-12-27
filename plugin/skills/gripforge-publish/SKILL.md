---
name: gripforge-publish
description: "Publish one version of a GripForge asset or pack to the community, or withdraw it. Use when the user asks to publish, share, make public or unpublish an asset. Never publish because a file was just imported or generated."
---

# Publish an asset to the community

Tell the version and its licenses, get a clear yes, then publish or withdraw one version.

Publishing shows one version of an asset to everyone: anyone may see it and add it to their own assets, and those copies stay after a withdrawal. It is never part of another task: an import or a generation publishes nothing.

## Steps

1. Read the asset: its versions, the one that is current, and its `licenses`.

   ```json
   {
     "tool": "asset_get",
     "arguments": {
       "asset_id": "$fixture.asset"
     }
   }
   ```

2. Tell the user which asset and which version would be published, and under which licenses. For an imported file, have them confirm that they have the right to share it. For a pack, tell them the items that nobody else will see: those whose `published` is false in `pack_items`. If the licenses must change, the user chooses the codes (`doc_search` with "asset labels") and `asset_update` sets them.

3. **Only after a clear yes from the user, for this exact action.** Publish that version. The answer gives the address of its page in the community.

   ```json
   {
     "tool": "asset_publish",
     "arguments": {
       "asset_id": "$fixture.asset",
       "version": 2,
       "published": true
     }
   }
   ```

4. **Only after a clear yes from the user, for this exact action.** Withdraw it the same way, with `published: false`. Tell the user that the copies already taken stay.

   ```json
   {
     "tool": "asset_publish",
     "arguments": {
       "asset_id": "$fixture.asset",
       "version": 2,
       "published": false
     }
   }
   ```

`$fixture.…` stands for a value read in an answer before, such as an identifier, or given by the user: never a value to guess.

The server holds the latest version of this text: read it with `doc_get`, `doc_id` `mcp/guides/publish`, when a tool answers something this text does not expect. No price is written here: the answers tell what a start costs.
