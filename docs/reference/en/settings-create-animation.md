# Create an animation: settings

[Tools reference](README.md) / [generation_open](generation_open.md)

What `generation_open` can choose in this page. For each generator: what it can start from, then the parameters of `generator_get` that `params` may hold. GripForge writes the address. Nothing starts. A text to write and an image file are never in the address: the user enters them.

## `animation.generate`

- `asset_id`: refused, with `validation.failed`.
- `job_id`: refused, with `validation.failed`.

No parameter of `generator_get` is listed for this page yet: one that is given comes back in the warning `page.not_filled`.

## Also accepted in `params`

Choices of the page itself. `generator_get` does not always list them.

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `kind` | `face` |  | Opens the page on a face animation, filmed with the webcam on a character of the account, or made by hand in the Animation studio: no generation, nothing is charged; a body animation when absent. Prepares a change, which the user may save. |
