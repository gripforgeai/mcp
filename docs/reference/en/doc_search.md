# doc_search

[Tools reference](README.md) / [Documentation](docs.md)

**Search the documentation**

Search the GripForge documentation and guides: tools, generations, credits, studios, errors, and the categories, tags and licenses an asset may have ("asset labels"). Returns one line per page; read one with doc_get.

|  |  |
| --- | --- |
| Runs | On GripForge |
| Scope of the key | `read` |
| Cost | Free |
| Answer | At once |
| Effect | Reads only |
| Since version | 1.0.0 |
| Page of the site | MCP documentation |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `query` | `string` | yes | A few words. Example: cost of a generation. |
| `language` | `"en" \| "fr"` | no | Language of the texts. |
| `response_format` | `"concise" \| "detailed"` | no | detailed adds the passage found. |
| `cursor` | `string` | no | next_cursor of the previous page. Leave out for the first one. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `results` | `object[]` | yes |  |
| `results[].doc_id` | `string` | yes | Pass it to doc_get. |
| `results[].title` | `string` | yes |  |
| `results[].summary` | `string` | yes |  |
| `results[].section` | `string \| null` | no | Section where it was found. |
| `results[].passage` | `string` | no |  |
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

### How a generation is paid

Call:

```json
{
  "name": "doc_search",
  "arguments": {
    "query": "generation cost"
  }
}
```

Result:

```json
{
  "results": "$any",
  "next_cursor": "$any",
  "warnings": []
}
```

`$any` stands for any value.

### What a studio accepts

Call:

```json
{
  "name": "doc_search",
  "arguments": {
    "query": "studio settings"
  }
}
```

Result:

```json
{
  "results": "$any",
  "next_cursor": "$any",
  "warnings": []
}
```

`$any` stands for any value.

### What a creation page accepts

Call:

```json
{
  "name": "doc_search",
  "arguments": {
    "query": "create settings"
  }
}
```

Result:

```json
{
  "results": "$any",
  "next_cursor": "$any",
  "warnings": []
}
```

`$any` stands for any value.

### The categories, main types, tags and license codes that exist

Call:

```json
{
  "name": "doc_search",
  "arguments": {
    "query": "asset labels"
  }
}
```

Result:

```json
{
  "results": "$any",
  "next_cursor": "$any",
  "warnings": []
}
```

`$any` stands for any value.
