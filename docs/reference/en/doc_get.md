# doc_get

[Tools reference](README.md) / [Documentation](docs.md)

**Read the documentation**

Read one page of the GripForge documentation, as Markdown. A long page first gives its introduction and its sections: call again with a section. Find a page with doc_search. A recipe per task of several steps: the doc_id mcp/guides lists them.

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
| `doc_id` | `string` | yes | Page, from doc_search. |
| `section` | `string` | no | One section of the page, from sections. |
| `language` | `"en" \| "fr"` | no | Language of the texts. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `doc_id` | `string` | yes |  |
| `title` | `string` | yes |  |
| `text` | `string` | yes | Markdown. |
| `complete` | `boolean` | yes | false: only the introduction is given, read the sections one by one. |
| `sections` | `object[]` | yes |  |
| `sections[].section` | `string` | yes |  |
| `sections[].title` | `string` | yes |  |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `doc.not_found` | This page or section does not exist. Find a page with doc_search; doc_get without section lists its sections. |
| `auth.scope` | This key does not have the "{scope}" scope. Ask the user to create a key that has it in https://gripforge.ai/account/api-keys/. |
| `http.forbidden` | The account of the user may not do this in this space, and another key would change nothing. Tell the user to ask someone who manages the space. |
| `rate.limited` | Wait {retry_after_s} seconds, then call again with the same arguments. |
| `tool.unavailable` | Tell the user and try again later. If the call starts, sends or changes something, look first with job_list or asset_get: it may have worked. To start a generation again, use the same idempotency_key. |

## Examples

### Read a page

Call:

```json
{
  "name": "doc_get",
  "arguments": {
    "doc_id": "$fixture.doc"
  }
}
```

Result:

```json
{
  "doc_id": "$fixture.doc",
  "title": "$any",
  "text": "$any",
  "complete": "$any",
  "sections": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Read one section, in French

Call:

```json
{
  "name": "doc_get",
  "arguments": {
    "doc_id": "$fixture.doc",
    "section": "$fixture.docSection",
    "language": "fr"
  }
}
```

Result:

```json
{
  "doc_id": "$fixture.doc",
  "title": "$any",
  "text": "$any",
  "complete": true,
  "sections": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### Read the settings of a studio

Call:

```json
{
  "name": "doc_get",
  "arguments": {
    "doc_id": "$fixture.studioSettings"
  }
}
```

Result:

```json
{
  "doc_id": "$fixture.studioSettings",
  "title": "$any",
  "text": "$any",
  "complete": "$any",
  "sections": "$any",
  "warnings": []
}
```

`$fixture.…` stands for a value of your own, such as an identifier. `$any` stands for any value.

### List the recipes

Call:

```json
{
  "name": "doc_get",
  "arguments": {
    "doc_id": "mcp/guides"
  }
}
```

Result:

```json
{
  "doc_id": "mcp/guides",
  "title": "$any",
  "text": "$any",
  "complete": "$any",
  "sections": "$any",
  "warnings": []
}
```

`$any` stands for any value.

### Read the steps of a recipe

Call:

```json
{
  "name": "doc_get",
  "arguments": {
    "doc_id": "mcp/guides/generate",
    "section": "steps"
  }
}
```

Result:

```json
{
  "doc_id": "mcp/guides/generate",
  "title": "$any",
  "text": "$any",
  "complete": true,
  "sections": "$any",
  "warnings": []
}
```

`$any` stands for any value.
