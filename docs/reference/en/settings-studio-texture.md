# Texture and sky studio: settings

[Tools reference](README.md) / [studio_open](studio_open.md)

What `studio_open` can put in place: a tab in `tab`, the rest by name in `settings`. GripForge checks the values and writes the address. A value outside this list gives `validation.failed`. Nothing here saves anything.

## Tabs

| Tab | Opens |
| --- | --- |
| `texture` | Alone in its page, without signing in, with a job to follow. In the normal page of the site when a setting is only read there. |
| `pinceau` | Alone in its page, without signing in, with a job to follow. In the normal page of the site when a setting is only read there. |
| `cartes`, only for a texture, not for a sky | Alone in its page, without signing in, with a job to follow. In the normal page of the site when a setting is only read there. |
| `phrase` | In the normal page of the site: the user is signed in, and no job follows it |

## In every tab

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `compare` | number from 1 to 999999 | `view` = `3d` or `both` | Number of the version shown behind the before / after curtain. |
| `curtain` | number from 0 to 97 | `view` = `3d` or `both` | Position of the before / after curtain, in %; 0 closes it. |
| `view` | `flat`, `3d`, `both` |  | Flat image, 3D view, or both. |
| `mosaic` | `true`, `false` | only for a texture, not for a sky | Repeats the image in the flat view. |
| `material` | number from 0 to 999 | only for a texture, not for a sky, `view` = `3d` or `both` | Material of the 3D model that wears the texture, by its rank in the file from 0. Only in the normal page of the site. |
| `shape` | `plane`, `cube`, `sphere`, `cylinder` | only for a texture, not for a sky, `view` = `3d` or `both` | Simple shape that wears the texture in 3D; `model` is then ignored. |
| `shape` | `mesh` | only for a texture, not for a sky, `view` = `3d` or `both` | The texture is worn by a 3D model (`model`). Only in the normal page of the site. |
| `model` | text | only for a texture, not for a sky, `view` = `3d` or `both` | Id of the 3D model that wears the texture; leave `shape` out, or `mesh`. Only in the normal page of the site. |
| `source` | `community` | only for a texture, not for a sky, `view` = `3d` or `both`, `model` | `community`: `model` is a published community version, shown without a copy; absent, it is one of your own models. Only in the normal page of the site. |
| `seamless` | `true`, `false` | only for a texture, not for a sky | Makes the edges of the texture join. Prepares a change, which the user may save. |
| `tile` | number from 0.01 to 100 | only for a texture, not for a sky, `seamless` = `true` | Side of one tile, in metres. Prepares a change, which the user may save. |
| `display` | `texture`, `wire`, `wireOnly`, `clay`, `color`, `roughness`, `metalness`, `normals`, `uv` | only for a texture, not for a sky, `view` = `3d` or `both` | How the 3D view draws the model: textured, wireframe, clay or a single channel. |
| `light` | `neutral`, `studio`, `sky`, `sunset`, `night` | only for a texture, not for a sky, `view` = `3d` or `both` | Lighting of the 3D view. |
| `floor` | `true`, `false` | only for a texture, not for a sky, `view` = `3d` or `both` | Shows the floor. |
| `etalon` | `off`, `mannequin`, `cube` | only for a texture, not for a sky, `view` = `3d` or `both` | Scale reference standing next to the model; it does not run the paid game format. |
| `etalonSize` | number from 0.01 to 100 | only for a texture, not for a sky, `view` = `3d` or `both`, `etalon` = `cube` | Edge of the reference cube, in metres. |
| `etalonX` | number from -100 to 100 | only for a texture, not for a sky, `view` = `3d` or `both`, `etalon` = `cube` | Sideways offset of the reference cube, in metres. |
| `etalonZ` | number from -100 to 100 | only for a texture, not for a sky, `view` = `3d` or `both`, `etalon` = `cube` | Front / back offset of the reference cube, in metres. |

## Tab `texture`

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `map` | `color`, `normal`, `height`, `roughness`, `metallic`, `occlusion`, `opacity`, `emissive` | only for a texture, not for a sky | Map shown flat; ignored when the texture does not have it. |
| `adjust` | object: `brightness` from -30 to 30, `contrast` from 0.5 to 2, `saturation` from 0 to 2.5, `hue` from -180 to 180, `warmth` from -30 to 30, `roughness` from 0 to 3, `metal` from 0 to 3, `normal` from 0 to 3, `cleanMetal` from 0 to 1, `matte` from 0 to 1, `matteMetal` from 0 to 1, `grain` from 0 to 0.2, `occlusion` from 0 to 3, `glow` from 0 to 4, `glowThreshold` from 0 to 100 |  | Colour and material adjustments shown live, neither baked nor saved. Prepares a change, which the user may save. |

## Tab `pinceau`

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `tool` | `move`, `brush`, `eraser`, `blur`, `stamp`, `fill`, `pick` |  | Tool in hand; `move` turns and moves the view without painting. |
| `target` | `color`, `roughness`, `metallic`, `height`, `opacity`, `emissive`, `zone` | only for a texture, not for a sky | Layer the brush paints. |
| `target` | `color`, `zone` |  | What the brush paints on a sky. |
| `size` | number from 1 to 1024 |  | Brush size, in pixels of the image; capped to the image. |
| `hardness` | number from 0 to 100 |  | Brush hardness, in %. |
| `strength` | number from 0 to 100 |  | Brush strength, in %. |
| `tolerance` | number from 0 to 100 |  | Colour tolerance of the fill, in %. |
| `color` | `#rrggbb` | `target` = `color` or `emissive` | Painted colour, or painted glow. |
| `level` | number from 0 to 100 | `target` = `roughness` or `metallic` or `opacity` | Painted amount for this layer, in %. |
| `relief` | `raise`, `dig`, `smooth` | `target` = `height` | What the brush does to the relief. |

## Tab `cartes`

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `map` | `color`, `normal`, `height`, `roughness`, `metallic`, `occlusion`, `opacity`, `emissive` | only for a texture, not for a sky | Map shown flat; ignored when the texture does not have it. |
| `adjust` | object: `brightness` from -30 to 30, `contrast` from 0.5 to 2, `saturation` from 0 to 2.5, `hue` from -180 to 180, `warmth` from -30 to 30, `roughness` from 0 to 3, `metal` from 0 to 3, `normal` from 0 to 3, `cleanMetal` from 0 to 1, `matte` from 0 to 1, `matteMetal` from 0 to 1, `grain` from 0 to 0.2, `occlusion` from 0 to 3, `glow` from 0 to 4, `glowThreshold` from 0 to 100 |  | Colour and material adjustments shown live, neither baked nor saved. Prepares a change, which the user may save. |

## Tab `phrase`

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `map` | `color`, `normal`, `height`, `roughness`, `metallic`, `occlusion`, `opacity`, `emissive` | only for a texture, not for a sky | Map shown flat; ignored when the texture does not have it. |
| `request` | free text, 500 characters at most |  | What to change on the texture or the sky, in words. Free text, placed in the field: carried by the session of the embedded page, never by the address. Nothing is launched. Prepares a change, which the user may save. No page takes it yet: the warning `page.not_filled` names it, and you give the text to the user, who enters it. |
| `tool` | `move`, `brush`, `eraser`, `fill` |  | Tool that marks the area of the request in words. |
| `size` | number from 1 to 1024 |  | Size of the tool that marks the area, in pixels of the image; capped to the image. |
