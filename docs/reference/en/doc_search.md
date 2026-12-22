# doc_search

[Tools reference](README.md) / [Documentation](docs.md)

**Search the documentation**

> **Planned.** This tool is not available yet.

Search the GripForge documentation and guides: tools, generations, credits, studios, errors. Returns one line per page; read one with doc_get.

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
  "results": [
    {
      "doc_id": "$any",
      "title": "$any",
      "summary": "$any",
      "section": "$any"
    }
  ],
  "next_cursor": "$any",
  "warnings": []
}
```

`$any` stands for any value.
