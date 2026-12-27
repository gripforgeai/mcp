---
name: gripforge-model-elements
description: "Read, export or import the elements inside a GripForge 3D model: animation clips, materials and texture maps, skeleton, LOD levels, weapon grip, face shapes. Use when the user asks to add an animation to a model, extract a clip or a texture from a model, replace a texture map, or list what a model contains."
---

# Import and export the animations and textures of a 3D model

Read what a 3D model holds, export clips or a material, add an animation or a texture to it.

> **Planned.** Not available yet: `clip_add`, `clip_extract`, `element_list`, `material_extract`, `material_update`. A step that calls one of them can only be done once the tool is in your list.

A 3D model holds its elements in its main GLB file: clips, skeleton and bones, materials and their maps, LOD levels, weapon grip, face shapes. `element_list` reads them. Exporting an element makes a new asset and leaves the model as it is. Putting one in makes a new version of the model, which does not become the current one.

## Steps

1. Read what the model holds. Every name used below comes from this answer: never guess the name of a clip or of a material. A material without a name, or with the name of another one, is given by its `index`, as `material_index`.

   ```json
   {
     "tool": "element_list",
     "arguments": {
       "asset_id": "$fixture.asset"
     }
   }
   ```

2. Export clips: together they become one new animation asset, with the bones, the movements and the face expressions, without the model.

   ```json
   {
     "tool": "clip_extract",
     "arguments": {
       "asset_id": "$fixture.asset",
       "clips": [
         "walk",
         "run"
       ],
       "name": "Knight walk and run"
     }
   }
   ```

3. Export a material: a new texture asset, its maps as files. With `map`, that image alone.

   ```json
   {
     "tool": "material_extract",
     "arguments": {
       "asset_id": "$fixture.asset",
       "material": "$fixture.material"
     }
   }
   ```

4. Each export returns a job of kind import. Read it, then save the files of the new asset with `asset_download`: see `mcp/guides/export`. The new asset has the licenses of the model.

   ```json
   {
     "tool": "job_get",
     "arguments": {
       "job_id": "$fixture.job"
     }
   }
   ```

5. Import an animation into the model. The animation must be an asset of the user first: a file of the computer goes through `mcp/guides/import`, a community asset through `asset_add`. `clips` chooses some of its clips; left out, all of them.

   ```json
   {
     "tool": "clip_add",
     "arguments": {
       "asset_id": "$fixture.asset",
       "from_asset_id": "$fixture.animation",
       "same_name": "keep_both"
     }
   }
   ```

6. Put a texture on a material, from a texture asset of the user. `maps` replaces only those maps; `replace` changes the whole material.

   ```json
   {
     "tool": "material_update",
     "arguments": {
       "asset_id": "$fixture.asset",
       "material": "$fixture.material",
       "from_asset_id": "$fixture.texture",
       "maps": [
         "color"
       ]
     }
   }
   ```

7. Both return a job. Its warnings say what the model cannot play: tell them to the user. The result is a new version: show it, and make it current only if the user accepts it, see `mcp/guides/versions`.

   ```json
   {
     "tool": "job_get",
     "arguments": {
       "job_id": "$fixture.job"
     }
   }
   ```

`$fixture.…` stands for a value read in an answer before, such as an identifier, or given by the user: never a value to guess.

## Bones and clips

Bones follow one naming, the GripForge one, set when a model or an animation is imported or generated; a custom creature keeps its own. `clip_add` matches bones by name and never renames or translates one. Missing bones or face shapes come as warnings and stop nothing. Only a model with neither skeleton nor face shapes (`asset.not_rigged`), or clips of which nothing is on the model (`asset.clips_incompatible`), is refused: a skeleton is made by a process, see `mcp/guides/rig`.

## Textures

`maps` takes `color`, `normal`, `orm` (occlusion, roughness, metal) and `emissive`. Without `replace`, the material keeps its other maps. `repeat` and `turn` only act on a texture that repeats. A material without UV answers `asset.material_no_uv`. The model does not get the licenses of what is put in by itself: before it is published it must have them.

## Skeleton, LOD, grip, face

They are made by processes of `generator_list` and read by `element_list`. They travel with the model: exporting the model exports them, see `mcp/guides/export`. To paint a map by hand, or to fit an animation by eye: `mcp/guides/studio`.

The server holds the latest version of this text: read it with `doc_get`, `doc_id` `mcp/guides/elements`, when a tool answers something this text does not expect. No price is written here: the answers tell what a start costs.
