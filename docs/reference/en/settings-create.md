# Create a 3D model: settings

[Tools reference](README.md) / [generation_open](generation_open.md)

What `generation_open` can choose in this page: names and values for `params`, the same as in `generator_get`. GripForge writes the address. Nothing starts. A text to write and an image file are never in the address: the user enters them; an image that is already an asset goes in `asset_id`.

## `model3d.generate`

| Name | What it does |
| --- | --- |
| `type` | Kind of model. |
| `profil` | Quality. |
| `peau` | Skin of a character. |
| `matieres` | Materials added to the model. |
| `triangles` | Number of triangles aimed at. |
| `options` | Ticked options, in place of those ticked by default for this type. |
| `style` | Drawing style; only when starting from a text, neither shown nor sent with an image. |

## `image.generate`

The page takes no parameter of this generator from its address.
