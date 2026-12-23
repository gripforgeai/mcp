# Create a HUD: settings

[Tools reference](README.md) / [generation_open](generation_open.md)

What `generation_open` can choose in this page: names and values for `params`, the same as in `generator_get`. GripForge writes the address. Nothing starts. A text to write and an image file are never in the address: the user enters them; an image that is already an asset goes in `asset_id`.

## `hud.concept`

| Name | What it does |
| --- | --- |
| `variantes` | Number of images proposed. |

## `hud.detect`

The page takes no parameter of this generator from its address.

## Also accepted in `params`

Choices of the page, for the generators that have them.

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `design` | `styleguide`, `free` |  | Drawn with the style guide, or in a free style. Prepares a change, which the user may save. |
