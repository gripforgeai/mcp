# Create a HUD: settings

[Tools reference](README.md) / [generation_open](generation_open.md)

What `generation_open` can choose in this page. For each generator: what it can start from, then the parameters of `generator_get` that `params` may hold. GripForge writes the address. Nothing starts. A text to write and an image file are never in the address: the user enters them.

## `hud.concept`

- `asset_id`: refused, with `validation.failed`.
- `job_id`: a generation already started, shown again. Then give neither `params` nor `asset_id`.

| Name | What it does |
| --- | --- |
| `variantes` | Number of images proposed. |

## `hud.detect`

- `asset_id`: the image to start from.
- `job_id`: a generation already started, shown again. Then give neither `params` nor `asset_id`.

No parameter of `generator_get` is listed for this page yet: one that is given comes back in the warning `page.not_filled`.

## Also accepted in `params`

Choices of the page itself. `generator_get` does not always list them.

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `design` | `styleguide`, `free` |  | Drawn with the style guide, or in a free style. Prepares a change, which the user may save. |
