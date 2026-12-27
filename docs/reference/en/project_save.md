# project_save

[Tools reference](README.md) / [My assets and community](assets.md)

**Create or change a project of My assets**

> **Planned.** This tool is not available yet.

Create a project of "My assets", or change one: its name, its theme, the assets sorted into it. Not a game. An asset is in one project or none: asset_ids moves them, and moved says where each was, to put them back. Before taking assets out of a project, get a clear yes from the user: a pack can no longer be changed once its items are not all in its project.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `write` |
| Cost | Free |
| Answer | At once |
| Effect | Writes |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Page of the site | My assets |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `project_id` | `string` | no | Project to change, from project_list. Left out: a new project, which needs name. "none": takes asset_ids out of their projects, with no other argument. |
| `name` | `string` | no | Name of the new project, or new name. |
| `theme_asset_id` | `string \| null` | no | HUD theme of the space of this key, which previews the HUDs of the project. null removes it. |
| `asset_ids` | `string[]` | no | Assets of the space of this key to move into the project. All are checked before anything is written. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `project` | `object \| null` | yes | The project as it is now. Null with project_id none. |
| `project.project_id` | `string` | yes |  |
| `project.name` | `string` | yes |  |
| `project.theme_asset_id` | `string \| null` | yes | HUD theme that previews the HUDs of the project. Null: none, or one of another space. |
| `moved` | `object[]` | yes | Where the assets moved were, one entry per place: call again with each to put them back. Empty when none moved. |
| `moved[].from_project_id` | `string \| null` | yes | Null: they were in no project. |
| `moved[].asset_ids` | `string[]` | yes |  |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `asset.not_found` | There is no such asset in the space of this key. Read its asset_id with asset_search, then call again. |
| `asset.asset_project_not_found` | There is no such project in the space of this key. Read its project_id with project_list, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### Create a project and sort two assets into it

Call:

```json
{
  "name": "project_save",
  "arguments": {
    "name": "Castle",
    "asset_ids": [
      "$fixture.asset3d",
      "$fixture.texture"
    ]
  }
}
```

Result:

```json
{
  "project": {
    "project_id": "$any",
    "name": "Castle",
    "theme_asset_id": null
  },
  "moved": [
    {
      "from_project_id": null,
      "asset_ids": [
        "$fixture.asset3d",
        "$fixture.texture"
      ]
    }
  ],
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Rename a project

Call:

```json
{
  "name": "project_save",
  "arguments": {
    "project_id": "$fixture.project",
    "name": "Castle, winter"
  }
}
```

Result:

```json
{
  "project": {
    "project_id": "$fixture.project",
    "name": "Castle, winter",
    "theme_asset_id": "$any"
  },
  "moved": [],
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Choose the theme that previews the HUDs of a project

Call:

```json
{
  "name": "project_save",
  "arguments": {
    "project_id": "$fixture.project",
    "theme_asset_id": "$fixture.theme"
  }
}
```

Result:

```json
{
  "project": {
    "project_id": "$fixture.project",
    "name": "$any",
    "theme_asset_id": "$fixture.theme"
  },
  "moved": [],
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Move an asset into a project

Call:

```json
{
  "name": "project_save",
  "arguments": {
    "project_id": "$fixture.project",
    "asset_ids": [
      "$fixture.asset3d"
    ]
  }
}
```

Result:

```json
{
  "project": {
    "project_id": "$fixture.project",
    "name": "$any",
    "theme_asset_id": "$any"
  },
  "moved": [
    {
      "from_project_id": null,
      "asset_ids": [
        "$fixture.asset3d"
      ]
    }
  ],
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Take an asset out of its project, once the user has said yes

Call:

```json
{
  "name": "project_save",
  "arguments": {
    "project_id": "none",
    "asset_ids": [
      "$fixture.asset3d"
    ]
  }
}
```

Result:

```json
{
  "project": null,
  "moved": [
    {
      "from_project_id": "$fixture.project",
      "asset_ids": [
        "$fixture.asset3d"
      ]
    }
  ],
  "warnings": "$any"
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Take the item of a pack out of the project of the pack, once the user has said yes: the pack is blocked

Call:

```json
{
  "name": "project_save",
  "arguments": {
    "project_id": "none",
    "asset_ids": [
      "$fixture.packItem"
    ]
  }
}
```

Result:

```json
{
  "project": null,
  "moved": [
    {
      "from_project_id": "$fixture.project",
      "asset_ids": [
        "$fixture.packItem"
      ]
    }
  ],
  "warnings": [
    {
      "code": "asset.pack_blocked",
      "message": "$any",
      "how_to_fix": "$any"
    }
  ]
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
