# generation_open

[Tools reference](README.md) / [Create](create.md)

**Open a creation page**

Open the page of the site that creates a model, a texture, a sky, an animation, a HUD, a HUD theme or a visual effect, with its settings already chosen. Nothing starts and nothing is charged: the user checks, then starts it there. A text is never put in the address: a warning names what is left to enter. To start it yourself, use generation_start.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `read` |
| Cost | Free |
| Answer | At once |
| Effect | Writes |
| Called twice with the same arguments | Same effect as once |
| Since version | 1.0.0 |
| Page of the site | Create a 3D model, Create a texture or a sky, Create an animation, Create a HUD, Create a HUD theme, Create a VFX |
| Need it answers | Open the page of a generation with its settings already filled in. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `generator` | `"model3d.generate" \| "image.generate" \| "texture.generate" \| "sky.generate" \| "hud.concept" \| "hud.detect" \| "hud.theme" \| "animation.generate" \| "vfx.generate"` | yes | Generator whose page is opened. |
| `params` | `object` | no | Settings to choose, named as in generator_get, or as listed for its page: doc_search "create settings". Left out: those of the page. |
| `asset_id` | `string` | no | Image to start from (model3d.generate, hud.detect), or asset to take the settings of (texture.generate, sky.generate). Others: validation.failed. |
| `job_id` | `string` | no | Generation of this generator to show again, given alone: model3d.generate, image.generate, hud.concept, hud.detect or hud.theme. Others: validation.failed. |

### Settings of each page

- [Create a 3D model: settings](settings-create.md)
- [Create a texture or a sky: settings](settings-create-texture.md)
- [Create a HUD: settings](settings-create-hud.md)
- [Create a HUD theme: settings](settings-create-theme.md)
- [Create an animation: settings](settings-create-animation.md)
- [Create a VFX: settings](settings-create-vfx.md)

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `url` | `string` | yes | Page to open, for the user. GripForge writes it: never build or change one. |
| `opened` | `"link" \| "window"` | yes | window: already on the screen of the user. link: give url to the user. |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `generation.unknown_option` | This generator does not exist. Read the identifiers with generator_list. |
| `generation.invalid_params` | Correct the parameters listed in "fields", each by its path (example: /params/type). generator_get gives the exact schema of this generator. |
| `generation.option_inactive` | This generator is not available for the moment. Choose another one with generator_list. |
| `asset.not_found` | There is no such asset in the space of this key. Read its asset_id with asset_search, then call again. |
| `job.not_found` | Read the current identifiers with job_list, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |

## Examples

### A 3D model, ready to start from an image

Call:

```json
{
  "name": "generation_open",
  "arguments": {
    "generator": "model3d.generate",
    "params": {
      "type": "object",
      "profil": "standard"
    },
    "asset_id": "$fixture.concept"
  }
}
```

Result:

```json
{
  "url": "$any",
  "opened": "link",
  "warnings": [
    {
      "code": "page.login_required",
      "message": "$any",
      "how_to_fix": "$any"
    }
  ]
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### A HUD: the text is left to the user

Call:

```json
{
  "name": "generation_open",
  "arguments": {
    "generator": "hud.concept",
    "params": {
      "prompt": "A wooden health bar",
      "variantes": "3",
      "design": "free"
    }
  }
}
```

Result:

```json
{
  "url": "$any",
  "opened": "link",
  "warnings": [
    {
      "code": "page.login_required",
      "message": "$any",
      "how_to_fix": "$any"
    },
    {
      "code": "page.not_filled",
      "message": "$any",
      "how_to_fix": "$any"
    }
  ]
}
```

`$any` stands for any value.

### A visual effect: its page takes no setting, the text is left to the user

Call:

```json
{
  "name": "generation_open",
  "arguments": {
    "generator": "vfx.generate",
    "params": {
      "prompt": "Blue sparks that burst from the ground"
    }
  }
}
```

Result:

```json
{
  "url": "$any",
  "opened": "link",
  "warnings": [
    {
      "code": "page.login_required",
      "message": "$any",
      "how_to_fix": "$any"
    },
    {
      "code": "page.not_filled",
      "message": "$any",
      "how_to_fix": "$any"
    }
  ]
}
```

`$any` stands for any value.

### The elements found in a HUD image, seen again in their page

Call:

```json
{
  "name": "generation_open",
  "arguments": {
    "generator": "hud.detect",
    "job_id": "$fixture.detectGeneration"
  }
}
```

Result:

```json
{
  "url": "$any",
  "opened": "link",
  "warnings": [
    {
      "code": "page.login_required",
      "message": "$any",
      "how_to_fix": "$any"
    }
  ]
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
