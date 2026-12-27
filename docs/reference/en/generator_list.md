# generator_list

[Tools reference](README.md) / [Create](create.md)

**List what can be generated**

Read this before saying that something cannot be made. New asset: 3D model, texture, sky, animation, image, HUD, visual effect. New version of an asset: skeleton, real size and orientation, edit by a sentence, LOD, finish, weapon grip, face. No sound, no game. Pages: follow next_cursor. With asset_id: what applies to this asset and kind. Then generator_get. Recipe: doc_get mcp/guides/generate.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `read` |
| Cost | Free |
| Answer | At once |
| Effect | Reads only |
| Since version | 1.0.0 |
| Page of the site | Create a 3D model, Create a texture or a sky, Create an animation, Create a HUD, 3D model studio, Texture and sky studio |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `asset_id` | `string` | no | Only the generators that can start from this asset. |
| `studio` | `string` | no | Only the generators of this studio. Example: 3d, texture, animation, hud. |
| `response_format` | `"concise" \| "detailed"` | no | detailed adds the names of the parameters. |
| `cursor` | `string` | no | next_cursor of the previous page. Leave out for the first one. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `generators` | `object[]` | yes |  |
| `generators[].generator` | `string` | yes |  |
| `generators[].title` | `string` | yes | Name for the user, in the language of the request. |
| `generators[].studio` | `string \| null` | yes | Studio this generator belongs to. Example: 3d, texture, animation, hud. |
| `generators[].needs_asset` | `boolean` | yes | true: it cannot start without an asset of the user, or an image. An optional one does not count. |
| `generators[].result` | `"new_asset" \| "new_version" \| "values"` | yes | new_version: a new version of the asset given. values: only values, no asset is created. Example: the colors of a HUD theme. |
| `generators[].from_cost` | `number \| null` | yes | Cost with the default parameters, in credits. Null when the account sees no cost. |
| `generators[].duration_s` | `number \| null` | yes | Estimated duration. Null when unknown. |
| `generators[].use` | `string` | no | One sentence: what it is for and on what it works, in the language of the request. |
| `generators[].param_names` | `string[]` | no | Only in generator_list, with detailed. |
| `next_cursor` | `string \| null` | yes | Pass it as cursor to read on. Null on the last page. |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `asset.not_found` | There is no such asset in the space of this key. Read its asset_id with asset_search, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |

## Examples

### What the Animation studio can generate

Call:

```json
{
  "name": "generator_list",
  "arguments": {
    "studio": "animation"
  }
}
```

Result:

```json
{
  "generators": [
    {
      "generator": "animation.generate",
      "title": "$any",
      "studio": "animation",
      "needs_asset": false,
      "result": "new_asset",
      "from_cost": 3,
      "duration_s": 90
    }
  ],
  "next_cursor": null,
  "warnings": []
}
```

`$any` stands for any value.

### What applies to a texture

Call:

```json
{
  "name": "generator_list",
  "arguments": {
    "asset_id": "$fixture.texture"
  }
}
```

Result:

```json
{
  "generators": [
    {
      "generator": "texture.maps",
      "title": "$any",
      "studio": "texture",
      "needs_asset": true,
      "result": "new_version",
      "from_cost": "$any",
      "duration_s": 15
    },
    {
      "generator": "texture.edit",
      "title": "$any",
      "studio": "texture",
      "needs_asset": true,
      "result": "new_version",
      "from_cost": "$any",
      "duration_s": 60
    }
  ],
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### What the HUD studio can generate, assets or values

Call:

```json
{
  "name": "generator_list",
  "arguments": {
    "studio": "hud"
  }
}
```

Result:

```json
{
  "generators": [
    {
      "generator": "hud.concept",
      "title": "$any",
      "studio": "hud",
      "needs_asset": false,
      "result": "new_asset",
      "from_cost": 2,
      "duration_s": 60
    },
    {
      "generator": "hud.detect",
      "title": "$any",
      "studio": "hud",
      "needs_asset": true,
      "result": "values",
      "from_cost": 1,
      "duration_s": 20
    },
    {
      "generator": "hud.generate",
      "title": "$any",
      "studio": "hud",
      "needs_asset": true,
      "result": "new_asset",
      "from_cost": 4,
      "duration_s": 120
    },
    {
      "generator": "hud.edit",
      "title": "$any",
      "studio": "hud",
      "needs_asset": true,
      "result": "new_version",
      "from_cost": 2,
      "duration_s": 90
    },
    {
      "generator": "hud.theme",
      "title": "$any",
      "studio": "hud",
      "needs_asset": false,
      "result": "values",
      "from_cost": 1,
      "duration_s": 25
    }
  ],
  "next_cursor": null,
  "warnings": []
}
```

`$any` stands for any value.
