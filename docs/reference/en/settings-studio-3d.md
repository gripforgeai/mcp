# 3D model studio: settings

[Tools reference](README.md) / [studio_open](studio_open.md)

What `studio_open` can put in place: a tab in `tab`, the rest by name in `settings`. GripForge checks the values and writes the address. A value outside this list gives `validation.failed`. Nothing here saves anything.

## Tabs

| Tab | Opens |
| --- | --- |
| `preview` | Alone in its page, without signing in, with a job to follow. In the normal page of the site when a setting is only read there. |
| `mesh` | Alone in its page, without signing in, with a job to follow. In the normal page of the site when a setting is only read there. |
| `texture` | Alone in its page, without signing in, with a job to follow. In the normal page of the site when a setting is only read there. |
| `rig` | Alone in its page, without signing in, with a job to follow. In the normal page of the site when a setting is only read there. |
| `face`, only for a character | Alone in its page, without signing in, with a job to follow. In the normal page of the site when a setting is only read there. |
| `dressing` | In the normal page of the site: the user is signed in, and no job follows it |
| `animation` | Alone in its page, without signing in, with a job to follow. In the normal page of the site when a setting is only read there. |
| `export` | Alone in its page, without signing in, with a job to follow. In the normal page of the site when a setting is only read there. |

These tabs only open the latest version: `dressing`. Another `version` gives `validation.failed`.

## In every tab

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `compare` | number from 1 to 999999 |  | Number of the version shown behind the before / after curtain; ignored when `paint` is present. |
| `curtain` | number from 0 to 97 |  | Position of the before / after curtain, in %; 0 closes it. |
| `light` | `neutral`, `studio`, `sky`, `sunset` |  | Lighting of the 3D view. |
| `etalon` | `off`, `mannequin`, `cube` |  | Scale reference standing next to the model; it does not run the paid game format. |
| `etalonSize` | number from 0.01 to 100 | `etalon` = `cube` | Edge of the reference cube, in metres. |
| `etalonX` | number from -100 to 100 | `etalon` = `cube` | Sideways offset of the reference cube, in metres. |
| `etalonZ` | number from -100 to 100 | `etalon` = `cube` | Front / back offset of the reference cube, in metres. |

## Tab `preview`

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `floor` | `true`, `false` |  | Shows the floor. |

## Tab `mesh`

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `display` | `texture`, `wire`, `wireOnly`, `clay`, `color`, `roughness`, `metalness`, `normals`, `uv` |  | How the 3D view draws the model: textured, wireframe, clay or a single channel. |
| `floor` | `true`, `false` |  | Shows the floor. |
| `unit` | `m`, `percent` |  | Unit of the size fields: metres or percent. |
| `lock` | `true`, `false` |  | Keeps the proportions while typing a size. |
| `scale` | list of 1 or 3 numbers from 0.0001 to 10000 |  | Scale factor, one for all or width, height, depth; shown as a preview. Prepares a change, which the user may save. |
| `turn` | list of texts, 24 at most |  | Quarter turns, in order, by axis; `-` turns the other way. Prepares a change, which the user may save. |
| `ground` | `true`, `false` |  | Puts the model on the ground. Prepares a change, which the user may save. |
| `pivot` | `bottom-center`, `center`, `origin` |  | Where the origin of the model goes. Prepares a change, which the user may save. |

## Tab `texture`

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `display` | `texture`, `wire`, `wireOnly`, `clay`, `color`, `roughness`, `metalness`, `normals`, `uv` |  | How the 3D view draws the model: textured, wireframe, clay or a single channel. |
| `light` | `night` | `paint` = `brush` or `phrase` | Night lighting, offered with the brush open only. |
| `floor` | `true`, `false` |  | Shows the floor. |
| `material` | number from 0 to 999 |  | Material adjusted or painted, by its rank in the file from 0; the whole model when absent. |
| `adjust` | object: `brightness` from -30 to 30, `contrast` from 0.5 to 2, `saturation` from 0 to 2.5, `hue` from -180 to 180, `warmth` from -30 to 30, `roughness` from 0 to 3, `metal` from 0 to 3, `normal` from 0 to 3, `cleanMetal` from 0 to 1, `matte` from 0 to 1, `matteMetal` from 0 to 1, `grain` from 0 to 0.2, `occlusion` from 0 to 3, `glow` from 0 to 4, `glowThreshold` from 0 to 100 |  | Colour and material adjustments shown live, neither baked nor saved; ignored when `paint` is present. Prepares a change, which the user may save. |
| `paint` | `brush` |  | Opens the brush on the images of the saved file. |
| `paint` | `phrase` |  | Opens the edit in words; nothing is launched. The request itself is given as `request`. Only in the normal page of the site. |
| `view` | `flat`, `3d`, `both` | `paint` = `brush` or `phrase` | Flat image, 3D view, or both. |
| `mosaic` | `true`, `false` | `paint` = `brush` or `phrase` | Repeats the image in the flat view. |
| `request` | free text, 500 characters at most | `paint` = `phrase` | What to change on the material opened, in words. Free text, placed in the field: carried by the session of the embedded page, never by the address. Nothing is launched. Prepares a change, which the user may save. No page takes it yet: the warning `page.not_filled` names it, and you give the text to the user, who enters it. |
| `tool` | `move`, `brush`, `eraser`, `blur`, `stamp`, `fill`, `pick` | `paint` = `brush` | Tool in hand; `move` turns and moves the view without painting. |
| `tool` | `move`, `brush`, `eraser`, `fill` | `paint` = `phrase` | Tool that marks the area of the request in words. Only in the normal page of the site. |
| `target` | `color`, `roughness`, `metallic`, `height`, `opacity`, `emissive`, `zone` | `paint` = `brush` | Layer the brush paints. |
| `size` | number from 1 to 1024 | `paint` = `brush` | Brush size, in pixels of the image; capped to the image. |
| `size` | number from 1 to 1024 | `paint` = `phrase` | Size of the tool that marks the area, in pixels of the image; capped to the image. Only in the normal page of the site. |
| `hardness` | number from 0 to 100 | `paint` = `brush` | Brush hardness, in %. |
| `strength` | number from 0 to 100 | `paint` = `brush` | Brush strength, in %. |
| `tolerance` | number from 0 to 100 | `paint` = `brush` | Colour tolerance of the fill, in %. |
| `color` | `#rrggbb` | `paint` = `brush`, `target` = `color` or `emissive` | Painted colour, or painted glow. |
| `level` | number from 0 to 100 | `paint` = `brush`, `target` = `roughness` or `metallic` or `opacity` | Painted amount for this layer, in %. |
| `relief` | `raise`, `dig`, `smooth` | `paint` = `brush`, `target` = `height` | What the brush does to the relief. |

## Tab `rig`

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `display` | `texture`, `clay` | `sub` = `skeleton` | Skin of the model in its own colours, or in grey clay. |
| `sub` | `skeleton`, `weights` |  | Page of the tab: the skeleton or the skin weights. |
| `bone` | text |  | Selected bone, by its name in the file; ignored when unknown. |
| `bones` | `true`, `false` |  | Shows the bones on the page opened. |
| `handle` | `rotate`, `move` | `sub` = `skeleton` | Handle on the bone: `rotate` poses it, `move` adjusts its place. |
| `gizmo` | `true`, `false` | `sub` = `skeleton` | Shows the handle on the selected bone. |
| `target` | `weights`, `zones` | `sub` = `weights` | What the brush paints: the weights of the bone or the skin zones. |
| `zone` | `soft`, `rigid`, `cloth`, `frozen` | `sub` = `weights`, `target` = `zones` | Skin zone painted. |
| `tool` | `brush`, `eraser`, `blur`, `pick`, `fill`, `select` | `sub` = `weights` | Tool of the weight brush; `select` picks a bone by clicking the skin. |
| `size` | number from 0.1 to 100 | `sub` = `weights` | Brush size, in cm. |
| `level` | number from 0 to 100 | `sub` = `weights` | Weight aimed at, in %. |
| `strength` | number from 0 to 100 | `sub` = `weights` | Brush strength, in %. |
| `hardness` | number from 0 to 100 | `sub` = `weights` | Brush hardness, in %. |
| `symmetry` | `true`, `false` | `sub` = `weights` | Paints both sides of the body. |
| `show` | `none`, `weight`, `map`, `zones` | `sub` = `weights` | Colouring of the skin: none, one bone, all bones or the zones. |

## Tab `face`

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `floor` | `true`, `false` |  | Shows the floor. |
| `sub` | `points`, `sliders`, `animations` | only for a character | Page of the tab: the points of the face, the sliders or the animations of the face. |
| `point` | text | only for a character, `sub` = `points` | Selected point of the face; ignored when unknown. |
| `symmetry` | `true`, `false` | only for a character, `sub` = `points` | Moves both sides of the face. |
| `size` | number from 30 to 120 | only for a character, `sub` = `points` | Area moved by a point, in % of the face width. |
| `expression` | object: a number by name, from 0 to 100 | only for a character | Expression tried on the model, in % by shape of the file; never saved. |
| `eyes` | object: `leftHeight` from -3 to 3, `leftCentre` from -3 to 3, `rightHeight` from -3 to 3, `rightCentre` from -3 to 3 | only for a character | Eye centring tried on the model, in mm; never saved. |
| `gaze` | `true`, `false` | only for a character | The eyes follow the camera. |
| `iris` | object: `hue` from -360 to 360, `saturation` from 0 to 10, `glow` from 0 to 100 | only for a character | Iris colour and eye glow, when the file allows it; saved with the version. Prepares a change, which the user may save. |
| `eye` | `left`, `right` | only for a character | Selected eye, when the eyes are globes. |
| `handle` | `rotate`, `move` | only for a character | Handle on the selected eye, when the eyes are globes. |

## Tab `dressing`

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `floor` | `true`, `false` |  | Shows the floor. |
| `sub` | `pieces`, `capes` |  | Page of the tab: the pieces or the capes. |
| `piece` | text |  | Selected piece, among those already worn; ignored when unknown. |
| `handle` | `rotate`, `move`, `scale` |  | Handle on the selected piece. |
| `bank` | `true`, `false` |  | Opens the bank of pieces. |

## Tab `animation`

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `floor` | `true`, `false` |  | Shows the floor. |
| `clip` | text |  | Clip played on the model, by its name in the file; ignored when unknown. |
| `speed` | number from 0.5 to 2 |  | Playback speed; it does not change the clip. |
| `bones` | `true`, `false` |  | Shows the bones. |
| `arms` | object: `spread` from 0 to 15, `shoulders` from -10 to 10, `forward` from -10 to 10 |  | Arm correction shown on the clips, in degrees. Prepares a change, which the user may save. |

## Tab `export`

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `floor` | `true`, `false` |  | Shows the floor. |
