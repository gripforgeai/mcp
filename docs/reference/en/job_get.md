# job_get

[Tools reference](README.md) / [Generations](jobs.md)

**Read a job**

State of a long job: generation, import or studio session. Gives progress, then the assets created or the values made, or the error. While it runs, wait poll_after_s seconds before reading it again. waiting_user: the user is still working in a studio. A studio session that is cancelled ended without saving. After a failure, never start again by yourself: read error.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `read` |
| Cost | Free |
| Answer | At once |
| Effect | Reads only |
| Since version | 1.0.0 |
| Page of the site | Generations in progress, Studio on its own page |
| Need it answers | Start a generation and follow it. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `job_id` | `string` | yes | id of the job, as returned by the tool that started it or by job_list. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `job` | `object` | yes |  |
| `job.id` | `string` | yes | Pass it as job_id. |
| `job.kind` | `"generation" \| "import" \| "studio"` | yes |  |
| `job.status` | `"queued" \| "running" \| "waiting_user" \| "succeeded" \| "failed" \| "cancelled"` | yes |  |
| `job.progress` | `number \| null` | yes |  |
| `job.title` | `string \| null` | no | Name for the user, in the language of the request. |
| `job.cost` | `number \| null` | no | Cost in credits. Null when the account sees no cost. |
| `job.charged` | `number \| null` | no | Credits really charged. Nothing is charged for a failure. |
| `job.poll_after_s` | `number \| null` | no | Seconds to wait before job_get. Null when the job is over. |
| `job.result` | `object \| null` | no |  |
| `job.result.assets` | `object[]` | yes |  |
| `job.result.assets[].asset_id` | `string` | yes |  |
| `job.result.assets[].version` | `integer \| null` | no |  |
| `job.result.assets[].name` | `string` | yes |  |
| `job.result.assets[].category` | `string` | yes | 3d, texture, sky, hud, animation… |
| `job.result.assets[].studio_url` | `string \| null` | no |  |
| `job.result.assets[].proposal` | `boolean` | no | True for a generated image that is not kept yet. |
| `job.result.values` | `object` | no | What was made or found instead of an asset. Example: a HUD theme, or the advice of an analysis before an import. |
| `job.error` | `object \| null` | no |  |
| `job.error.code` | `string` | yes |  |
| `job.error.message` | `string` | yes |  |
| `job.error.how_to_fix` | `string` | yes |  |
| `job.error.url` | `string \| null` | no | Page to give to the user. |
| `job.error.fields` | `object \| null` | no | Messages by path of the faulty argument. Example of a path: /params/type. |
| `job.error.fields.*` | `string[]` | no |  |
| `job.error.retry_after_s` | `number \| null` | no | Seconds to wait before calling again. |
| `job.studio_url` | `string \| null` | no |  |
| `job.next` | `object \| null` | no | The next call, ready to send. |
| `job.next.tool` | `string` | yes |  |
| `job.next.args` | `object` | yes |  |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `job.not_found` | Read the current identifiers with job_list, then call again. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |

## Examples

### A finished generation

Call:

```json
{
  "name": "job_get",
  "arguments": {
    "job_id": "$fixture.generation"
  }
}
```

Result:

```json
{
  "job": {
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
  },
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### A finished HUD theme: values, no asset

Call:

```json
{
  "name": "job_get",
  "arguments": {
    "job_id": "$fixture.themeGeneration"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$fixture.themeGeneration",
    "kind": "generation",
    "status": "succeeded",
    "progress": 100,
    "title": "$any",
    "cost": "$any",
    "charged": "$any",
    "poll_after_s": null,
    "result": {
      "assets": [],
      "values": {
        "summary": "$any",
        "vars": "$any"
      }
    },
    "error": null,
    "studio_url": null,
    "next": null
  },
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### The elements found in a HUD image

Call:

```json
{
  "name": "job_get",
  "arguments": {
    "job_id": "$fixture.detectGeneration"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$fixture.detectGeneration",
    "kind": "generation",
    "status": "succeeded",
    "progress": 100,
    "title": "$any",
    "cost": "$any",
    "charged": "$any",
    "poll_after_s": null,
    "result": {
      "assets": [],
      "values": {
        "style": "$any",
        "palette": [
          "$any"
        ],
        "elements": [
          {
            "name": "$any",
            "kind": "health",
            "description": "$any",
            "zone": {
              "x": 0.03,
              "y": 0.05,
              "width": 0.24,
              "height": 0.08
            }
          }
        ]
      }
    },
    "error": null,
    "studio_url": null,
    "next": null
  },
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### A generation that failed: nothing charged

Call:

```json
{
  "name": "job_get",
  "arguments": {
    "job_id": "$fixture.failedGeneration"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$fixture.failedGeneration",
    "kind": "generation",
    "status": "failed",
    "progress": "$any",
    "title": "$any",
    "cost": "$any",
    "charged": 0,
    "poll_after_s": null,
    "result": null,
    "error": {
      "code": "job.failed",
      "message": "$any",
      "how_to_fix": "$any"
    },
    "studio_url": null,
    "next": null
  },
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### A file that could not be converted

Call:

```json
{
  "name": "job_get",
  "arguments": {
    "job_id": "$fixture.failedImport"
  }
}
```

Result:

```json
{
  "job": {
    "id": "$fixture.failedImport",
    "kind": "import",
    "status": "failed",
    "progress": "$any",
    "title": "$any",
    "cost": "$any",
    "charged": 0,
    "poll_after_s": null,
    "result": "$any",
    "error": {
      "code": "asset.conversion_failed",
      "message": "$any",
      "how_to_fix": "$any"
    },
    "studio_url": null,
    "next": null
  },
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.
