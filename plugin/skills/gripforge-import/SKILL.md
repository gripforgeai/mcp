---
name: gripforge-import
description: "Import files into GripForge as a new asset or as a new version of an asset: 3D model, texture maps, sky faces, animation, visual effect, image, sound, HUD archive. Use when the user asks to import, upload, send or add a file of their computer to GripForge."
---

# Import a file

Analyze the files, ask where they come from, then import them as a new asset or a new version.

Bring files of the user into GripForge: a new asset, or a new version of an asset. With the local program, `asset_upload` sends files of the computer. Connected to the hosted server alone, use `upload_start` then `upload_finish`: see the section below. Both take the same arguments.

## Steps

1. Look at the files first, with `analyze`. Nothing is imported: the answer is a job of kind import.

   ```json
   {
     "tool": "asset_upload",
     "arguments": {
       "file_path": "/projects/castle/well.glb",
       "analyze": true
     }
   }
   ```

2. Read the job after `poll_after_s` seconds. Once `succeeded`, `result.values` holds the advice of the analysis: what the files are, what would be converted, what is missing.

   ```json
   {
     "tool": "job_get",
     "arguments": {
       "job_id": "$fixture.analysis"
     }
   }
   ```

3. Ask the user what the analysis cannot know: the name, the category, where the file comes from (author, license as received, made by an AI or not), and the licenses of the new asset. Never guess an origin or a license: an analysis may suggest one, the user decides. `doc_search` with "asset labels" finds the categories, main types and license codes. With a normal map, ask its convention for `normal_format`.

4. Import: the same files, without `analyze`, with `analysis_id` so that nothing is sent or measured twice. Add `origin` and `licenses` exactly as the user gave them: none is written in this example, so that none is copied. Without `licenses`, the asset gets `gripforge-only`: the asset can be published later. `private-only` is the license that forbids it.

   ```json
   {
     "tool": "asset_upload",
     "arguments": {
       "file_path": "/projects/castle/well.glb",
       "category": "3d",
       "name": "Stone well",
       "analysis_id": "$fixture.analysis"
     }
   }
   ```

5. Read the job until it ends. `succeeded`: `result.assets` names the asset and its version. `failed`: read `error` and do what `how_to_fix` says; never start again by yourself.

   ```json
   {
     "tool": "job_get",
     "arguments": {
       "job_id": "$fixture.job"
     }
   }
   ```

6. A new version of an asset that exists: give `asset_id` instead of `category` and `name`. The version does not become the current one: see `mcp/guides/versions`.

   ```json
   {
     "tool": "asset_upload",
     "arguments": {
       "file_path": "/projects/castle/well.glb",
       "asset_id": "$fixture.asset",
       "notes": "Lighter roof"
     }
   }
   ```

`$fixture.…` stands for a value read in an answer before, such as an identifier, or given by the user: never a value to guess.

## Several files for one asset

`file_path` is the main file: the model, the color of a texture, the face `px` of a sky, or a ZIP. `files` adds the others, each with `as`: a map of a texture (`color`, `normal`, `roughness`, `orm`…), a face of a sky (`px`, `nx`, `py`, `ny`, `pz`, `nz`), or `blend`, the Blender source of a model. In a ZIP of maps, every map is named by its `path` inside the archive.

A visual effect, category `vfx`, is a GLB: send it, a ZIP that holds it, or a Blender or FBX file, which is converted. A JSON file is refused.

The files of one call become one asset, never several: one import per asset.

## Without the local program

1. `upload_start` for each file, with `file_name`, `content_type` and `size_bytes`: it returns the addresses of its parts.
2. Send the bytes of every part to its address with PUT, without any key.
3. `upload_finish` with the `upload_id` of the main file, and the same arguments as above: `analyze`, then `analysis_id`, `origin`, `licenses`. It returns the same job.

After a cut, or once the addresses have expired, `upload_start` with `upload_id` alone returns the parts that are missing, with new addresses. An upload lives 24 hours.

## After the import

- `job_list` is sure to list an import only while its file is converted and a short time after: later, find the asset with `asset_search`.
- An import publishes nothing. To share the asset with the community: `mcp/guides/publish`.
- An image for the page of an asset is not an import: `media_upload`, or `asset_update` with `media`.
- An animation or a texture to put inside a 3D model: `mcp/guides/elements`.

The server holds the latest version of this text: read it with `doc_get`, `doc_id` `mcp/guides/import`, when a tool answers something this text does not expect. No price is written here: the answers tell what a start costs.
