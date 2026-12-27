# generator_get

[Tools reference](README.md) / [Create](create.md)

**Read a generator**

Exact parameters of a generator, as a JSON Schema: values, defaults, limits, and the rules between them. Also what the site recommends for each type. Read it before generation_start: never guess a parameter.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `read` |
| Cost | Free |
| Answer | At once |
| Effect | Reads only |
| Since version | 1.0.0 |
| Page of the site | Create a 3D model, Create a texture or a sky, Create an animation, Create a HUD |
| Need it answers | Start a generation and follow it. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `generator` | `string` | yes | Generator id from generator_list. Example: model3d.generate. |
| `response_format` | `"concise" \| "detailed"` | no | detailed adds examples of the site. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `generator` | `object` | yes |  |
| `generator.generator` | `string` | yes |  |
| `generator.title` | `string` | yes | Name for the user, in the language of the request. |
| `generator.studio` | `string \| null` | yes | Studio this generator belongs to. Example: 3d, texture, animation, hud. |
| `generator.needs_asset` | `boolean` | yes | true: it cannot start without an asset of the user, or an image. An optional one does not count. |
| `generator.result` | `"new_asset" \| "new_version" \| "values"` | yes | new_version: a new version of the asset given. values: only values, no asset is created. Example: the colors of a HUD theme. |
| `generator.from_cost` | `number \| null` | yes | Cost with the default parameters, in credits. Null when the account sees no cost. |
| `generator.duration_s` | `number \| null` | yes | Estimated duration. Null when unknown. |
| `generator.use` | `string` | no | One sentence: what it is for and on what it works, in the language of the request. |
| `generator.param_names` | `string[]` | no | Only in generator_list, with detailed. |
| `params_schema` | `object` | yes | JSON Schema of params: names, values, defaults, limits. Few have a description. An image is given by its asset_id. |
| `rules` | `string[]` | yes | What the schema cannot say: one sentence per rule, which starts with the name of the parameter. |
| `recommended` | `object[]` | yes | Settings that the page of the site selects by itself. |
| `recommended[].when` | `object` | yes | Values of params for which it holds. A list: any of them. Empty: always. |
| `recommended[].params` | `object` | yes |  |
| `examples` | `object[]` | no |  |
| `examples[].name` | `string` | yes |  |
| `examples[].asset_id` | `string \| null` | no | Image of the example. |
| `examples[].thumbnail_url` | `string \| null` | no |  |
| `examples[].params` | `object` | yes |  |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `generation.unknown_option` | This generator does not exist. Read the identifiers with generator_list. |
| `generation.option_inactive` | This generator is not available for the moment. Choose another one with generator_list. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |

## Examples

### Put a model in game format

Call:

```json
{
  "name": "generator_get",
  "arguments": {
    "generator": "model3d.etalon"
  }
}
```

Result:

```json
{
  "generator": {
    "generator": "model3d.etalon",
    "title": "$any",
    "studio": "3d",
    "needs_asset": true,
    "result": "new_version",
    "from_cost": 0,
    "duration_s": null
  },
  "params_schema": "$any",
  "rules": "$any",
  "recommended": [],
  "warnings": []
}
```

`$any` stands for any value.

### Create a 3D model, with examples

Call:

```json
{
  "name": "generator_get",
  "arguments": {
    "generator": "model3d.generate",
    "response_format": "detailed"
  }
}
```

Result:

```json
{
  "generator": {
    "generator": "model3d.generate",
    "title": "$any",
    "studio": "3d",
    "needs_asset": true,
    "result": "new_asset",
    "from_cost": 10,
    "duration_s": 600
  },
  "params_schema": "$any",
  "rules": "$any",
  "recommended": "$any",
  "examples": [],
  "warnings": []
}
```

`$any` stands for any value.

### HUD theme from a sentence: values, no asset

Call:

```json
{
  "name": "generator_get",
  "arguments": {
    "generator": "hud.theme"
  }
}
```

Result:

```json
{
  "generator": {
    "generator": "hud.theme",
    "title": "$any",
    "studio": "hud",
    "needs_asset": false,
    "result": "values",
    "from_cost": 1,
    "duration_s": 25
  },
  "params_schema": "$any",
  "rules": "$any",
  "recommended": [],
  "warnings": []
}
```

`$any` stands for any value.
