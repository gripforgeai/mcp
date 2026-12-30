# Create a HUD: settings

[Tools reference](README.md) / [generation_open](generation_open.md)

What `generation_open` can choose in this page. For each generator: what it can start from, then the parameters of `generator_get` that `params` may hold. GripForge writes the address. Nothing starts. A text to write and an image file are never in the address: the user enters them.

## `hud.concept`

- `asset_id`: refused, with `validation.failed`.
- `job_id`: a generation already started, shown again. Then give neither `params` nor `asset_id`.

| Name | What it does |
| --- | --- |
| `design` | Drawn with the style guide, or in a free style. |
| `variantes` | Number of images proposed. |

## `hud.detect`

- `asset_id`: the image to start from.
- `job_id`: a generation already started, shown again. Then give neither `params` nor `asset_id`.

| Name | What it does |
| --- | --- |
| `design` | Drawn with the style guide, or in a free style. |
