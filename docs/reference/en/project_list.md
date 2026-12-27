# project_list

[Tools reference](README.md) / [My assets and community](assets.md)

**List the projects of My assets**

> **Planned.** This tool is not available yet.

List the projects of "My assets": the folders in which the user sorts assets. They are not games. A pack only holds assets of one same project: read this before pack_save. asset_search with project_id lists the assets of a project; project_save creates one or moves assets. Recipe: doc_get mcp/guides/packs.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `read` |
| Cost | Free |
| Answer | At once |
| Effect | Reads only |
| Since version | 1.0.0 |
| Page of the site | My assets |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `cursor` | `string` | no | next_cursor of the previous page. Leave out for the first one. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `projects` | `object[]` | yes | In the order of the site. |
| `projects[].project_id` | `string` | yes |  |
| `projects[].name` | `string` | yes |  |
| `projects[].theme_asset_id` | `string \| null` | yes | HUD theme that previews the HUDs of the project. Null: none, or one of another space. |
| `total` | `integer` | yes |  |
| `next_cursor` | `string \| null` | yes | Pass it as cursor to read on. Null on the last page. |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |

## Examples

### The projects of the space

Call:

```json
{
  "name": "project_list",
  "arguments": {}
}
```

Result:

```json
{
  "projects": [
    {
      "project_id": "$fixture.project",
      "name": "$any",
      "theme_asset_id": null
    }
  ],
  "total": "$any",
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
