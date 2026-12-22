# job_list

[Tools reference](README.md) / [Generations](jobs.md)

**List jobs**

> **Planned.** This tool is not available yet.

Jobs of the space, latest first: generations, imports and studio sessions, in progress or finished. Use it to find a job_id again, or to see what is still running.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `read` |
| Cost | Free |
| Answer | At once |
| Effect | Reads only |
| Since version | 1.0.0 |
| Page of the site | Generations in progress, Past generations |
| Need it answers | Start a generation and follow it. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `state` | `"active" \| "finished"` | no | active: queued, running or waiting for the user. Left out: all. |
| `kind` | `"generation" \| "import" \| "studio"` | no | Only this kind of job. |
| `cursor` | `string` | no | next_cursor of the previous page. Leave out for the first one. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `jobs` | `object[]` | yes |  |
| `jobs[].id` | `string` | yes | Pass it as job_id. |
| `jobs[].kind` | `"generation" \| "import" \| "studio"` | yes |  |
| `jobs[].status` | `"queued" \| "running" \| "waiting_user" \| "succeeded" \| "failed" \| "cancelled"` | yes |  |
| `jobs[].progress` | `number \| null` | yes | Percentage. |
| `jobs[].title` | `string \| null` | no |  |
| `jobs[].cost` | `number \| null` | no | Cost in credits. Null when the account sees no cost. |
| `jobs[].charged` | `number \| null` | no | Credits really charged. Nothing is charged for a failure. |
| `jobs[].poll_after_s` | `number \| null` | no | Seconds to wait before job_get. Null when the job is over. |
| `jobs[].result` | `object \| null` | no |  |
| `jobs[].result.assets` | `object[]` | yes |  |
| `jobs[].result.assets[].asset_id` | `string` | yes |  |
| `jobs[].result.assets[].version` | `integer \| null` | no | Version number. |
| `jobs[].result.assets[].name` | `string` | yes |  |
| `jobs[].result.assets[].category` | `string` | yes | 3d, texture, sky, hud, animation… |
| `jobs[].result.assets[].studio_url` | `string \| null` | no | Studio page of this asset. |
| `jobs[].result.assets[].proposal` | `boolean` | no | True for a generated image that is not kept yet. |
| `jobs[].result.values` | `object` | no | What was made when no asset is created: assets is then empty. Example: a HUD theme. |
| `jobs[].error` | `object \| null` | no |  |
| `jobs[].error.code` | `string` | yes | Stable code. |
| `jobs[].error.message` | `string` | yes |  |
| `jobs[].error.how_to_fix` | `string` | yes | What to do before calling again. |
| `jobs[].error.url` | `string \| null` | no | Page to give to the user. |
| `jobs[].error.fields` | `object \| null` | no | Messages by path of the faulty argument. |
| `jobs[].error.fields.*` | `string[]` | no |  |
| `jobs[].error.retry_after_s` | `number \| null` | no | Seconds to wait before calling again. |
| `jobs[].studio_url` | `string \| null` | no |  |
| `jobs[].next` | `object \| null` | no | The next call, ready to send. |
| `jobs[].next.tool` | `string` | yes |  |
| `jobs[].next.args` | `object` | yes |  |
| `next_cursor` | `string \| null` | yes | Pass it as cursor to read on. Null on the last page. |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes | Stable code. |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes | What to do about it. |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in the account page of https://gripforge.ai. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | This service is not available right now and nothing was charged. Tell the user and try again later. |

## Examples

### Finished generations

Call:

```json
{
  "name": "job_list",
  "arguments": {
    "state": "finished",
    "kind": "generation"
  }
}
```

Result:

```json
{
  "jobs": [
    {
      "id": "$fixture.generation",
      "kind": "generation",
      "status": "succeeded",
      "progress": 100,
      "title": "$any",
      "cost": "$any",
      "charged": "$any",
      "poll_after_s": null,
      "result": {
        "assets": [
          {
            "asset_id": "$any",
            "version": 1,
            "name": "$any",
            "category": "3d",
            "studio_url": "$any"
          }
        ]
      },
      "error": null,
      "studio_url": "$any",
      "next": null
    }
  ],
  "next_cursor": null,
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### What is running

Call:

```json
{
  "name": "job_list",
  "arguments": {
    "state": "active"
  }
}
```

Result:

```json
{
  "jobs": [],
  "next_cursor": null,
  "warnings": []
}
```
