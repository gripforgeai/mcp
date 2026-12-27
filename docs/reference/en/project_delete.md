# project_delete

[Tools reference](README.md) / [My assets and community](assets.md)

**Delete a project of My assets**

> **Planned.** This tool is not available yet.

Delete for good a project of "My assets". Its assets are not deleted: they stay, in no project. Two steps: without confirm, nothing is deleted and the answer lists the assets that leave the project and the packs that can no longer be changed. Show it, get a clear yes from the user, then call again with the confirm it gave. Recipe: doc_get mcp/guides/packs.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `delete` |
| Cost | Free |
| Answer | At once |
| Effect | Deletes or stops something |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| Page of the site | My assets |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `project_id` | `string` | yes | Project of the space of this key, from project_list. |
| `confirm` | `string` | no | Left out: a preview. To delete: the confirm of the preview that the user accepted. An empty one is refused. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `deleted` | `boolean` | yes | false: a preview, nothing was deleted. true: the project is gone for good. |
| `project` | `object` | yes |  |
| `project.project_id` | `string` | yes |  |
| `project.name` | `string` | yes |  |
| `project.theme_asset_id` | `string \| null` | yes | HUD theme that previews the HUDs of the project. Null: none, or one of another space. |
| `released` | `object[]` | yes | Assets that leave the project and stay, in no project: the first 50. asset_search with project_id lists them all. |
| `released[].asset_id` | `string` | yes |  |
| `released[].name` | `string` | yes |  |
| `released_total` | `integer` | yes |  |
| `blocked_packs` | `object[]` | yes | Packs that can no longer be changed afterwards, until project_save sorts them and their items into one project. Tell the user before they say yes. |
| `blocked_packs[].asset_id` | `string` | yes |  |
| `blocked_packs[].name` | `string` | yes |  |
| `confirm` | `string \| null` | yes | Preview: what to send back to delete exactly this. Null once it is done. |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `asset.asset_project_not_found` | There is no such project in the space of this key. Read its project_id with project_list, then call again. |
| `asset.delete_changed` | Nothing was deleted: what would be deleted is no longer what the user accepted. Call again without confirm, show the new preview to the user, and get a new clear yes. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |
| `tool.outcome_unknown` | The action may have taken place: charged, made an asset, changed a pack, a project or the team, or deleted versions. Do not call again before you know: look with job_list, asset_search, asset_get, project_list, member_list and account_get, and tell the user. To start a generation again, use the same idempotency_key: it is never charged twice. |

## Examples

### Preview: what deleting a project would change

Call:

```json
{
  "name": "project_delete",
  "arguments": {
    "project_id": "$fixture.project"
  }
}
```

Result:

```json
{
  "deleted": false,
  "project": {
    "project_id": "$fixture.project",
    "name": "$any",
    "theme_asset_id": "$any"
  },
  "released": "$any",
  "released_total": "$any",
  "blocked_packs": "$any",
  "confirm": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Delete it, once the user has said yes to that preview

Call:

```json
{
  "name": "project_delete",
  "arguments": {
    "project_id": "$fixture.project",
    "confirm": "$fixture.projectConfirm"
  }
}
```

Result:

```json
{
  "deleted": true,
  "project": {
    "project_id": "$fixture.project",
    "name": "$any",
    "theme_asset_id": "$any"
  },
  "released": "$any",
  "released_total": "$any",
  "blocked_packs": "$any",
  "confirm": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
