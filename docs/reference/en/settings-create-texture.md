# Create a texture or a sky: settings

[Tools reference](README.md) / [generation_open](generation_open.md)

What `generation_open` can choose in this page. For each generator: what it can start from, then the parameters of `generator_get` that `params` may hold. GripForge writes the address. Nothing starts. A text to write and an image file are never in the address: the user enters them.

## `texture.generate`

- `asset_id`: the asset whose settings are taken again.
- `job_id`: refused, with `validation.failed`.

| Name | What it does |
| --- | --- |
| `matiere` | Material of the texture. |
| `theme` | Universe of the texture. |
| `pose` | Repeated texture or single image. |
| `taille` | Side of one tile, in metres. |
| `format` | Shape of the image. |
| `options` | Ticked options. |
| `style` | Drawing style. |
| `resolution` | Resolution of the image. |
| `variantes` | Number of images proposed. |

## `sky.generate`

- `asset_id`: the asset whose settings are taken again.
- `job_id`: refused, with `validation.failed`.

| Name | What it does |
| --- | --- |
| `moment` | Time of day of the sky. |
| `meteo` | Weather of the sky. |
| `style` | Drawing style. |
| `resolution` | Resolution of the image. |
| `variantes` | Number of images proposed. |
