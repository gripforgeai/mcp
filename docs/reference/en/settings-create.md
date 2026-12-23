# Create a 3D model: settings

[Tools reference](README.md) / [generation_open](generation_open.md)

What `generation_open` can choose in this page. For each generator: what it can start from, then the parameters of `generator_get` that `params` may hold. GripForge writes the address. Nothing starts. A text to write and an image file are never in the address: the user enters them.

## `model3d.generate`

- `asset_id`: the image to start from.
- `job_id`: a generation already started, shown again. Then give neither `params` nor `asset_id`.

| Name | What it does |
| --- | --- |
| `type` | Kind of model. |
| `profil` | Quality. |
| `options` | Ticked options, in place of those ticked by default for this type. |
| `peau` | Skin of a character. |
| `matieres` | Materials added to the model. |
| `triangles` | Number of triangles aimed at. |
| `style` | Style the image of `asset_id` was drawn in, sent with the 3D model; without `asset_id`, neither shown nor sent. |

## `image.generate`

- `asset_id`: refused, with `validation.failed`.
- `job_id`: a generation already started, shown again. Then give neither `params` nor `asset_id`.

| Name | What it does |
| --- | --- |
| `type` | Kind of model. |
| `profil` | Quality of the 3D model made afterwards from the chosen drawing; neither shown nor sent with the drawing. |
| `options` | Options of the 3D model made afterwards from the chosen drawing, in place of those ticked by default; neither shown nor sent with the drawing. |
| `style` | Drawing style. |
