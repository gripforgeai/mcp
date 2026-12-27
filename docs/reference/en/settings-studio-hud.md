# HUD studio: settings

[Tools reference](README.md) / [studio_open](studio_open.md)

What `studio_open` can put in place: a tab in `tab`, the rest by name in `settings`. GripForge checks the values and writes the address. A value outside this list gives `validation.failed`. Nothing here saves anything.

## Tabs

| Tab | Opens |
| --- | --- |
| `request` | In the normal page of the site: the user is signed in, and no job follows it |
| `settings` | Alone in its page, without signing in, with a job to follow. In the normal page of the site when a setting is only read there. |
| `code` | Alone in its page, without signing in, with a job to follow. In the normal page of the site when a setting is only read there. |

## In every tab

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `compare` | number from 1 to 999999 |  | Number of the version shown behind the before / after curtain. |
| `curtain` | number from 0 to 97 | `compare` | Position of the before / after curtain, in %; 0 closes it. |
| `language` | text |  | Language of the HUD texts, among those of the HUD. |
| `settings` | object: a value by name |  | Free settings declared by the HUD: `name:value`, `values.name:value` or `--variable:#rrggbb`; switches (1 or 0), numbers, choices and colours only. Prepares a change, which the user may save. |
| `design` | `styleguide`, `free` |  | Drawn with the style guide, or in a free style. Prepares a change, which the user may save. |
| `screen` | `element`, `computer`, `phone` |  | Preview: the element alone, a computer screen or a phone. |
| `direction` | `landscape`, `portrait` | `screen` = `phone` | Which way the phone is held. |
| `backdrop` | `scene`, `light`, `dark` |  | Backdrop of the preview. |
| `sample` | text |  | Sample scene of the HUD shown, by its name; ignored when unknown. |
| `theme` | text |  | Theme worn by the preview only: id of a theme asset, or `none`. Only in the normal page of the site. |

## Tab `request`

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `tool` | `select`, `brush`, `eraser`, `rect` |  | Tool that marks what the request is about: pick elements or draw an area. |
| `size` | number from 2.5 to 100 |  | Size of the area brush, in % of the largest one. |
| `elements` | list of texts, 30 at most |  | Elements the request is about, by their mark in the HUD (`data-gf-id`) or `tag.class`; unknown marks are ignored. |
| `request` | free text, 500 characters at most |  | What to change on the HUD, in words. Free text, placed in the field: carried by the session of the embedded page, never by the address. Nothing is launched. Prepares a change, which the user may save. No page takes it yet: the warning `page.not_filled` names it, and you give the text to the user, who enters it. |

## Tab `code`

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `elements` | list of texts, 30 at most |  | Elements the request is about, by their mark in the HUD (`data-gf-id`) or `tag.class`; unknown marks are ignored. |
| `file` | text |  | Code file shown, by its path; ignored when unknown. |
