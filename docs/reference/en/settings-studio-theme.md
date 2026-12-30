# HUD theme studio: settings

[Tools reference](README.md) / [studio_open](studio_open.md)

What `studio_open` can put in place: a tab in `tab`, the rest by name in `settings`. GripForge checks the values and writes the address. A value outside this list gives `validation.failed`. Nothing here saves anything.

## Tabs

| Tab | Opens |
| --- | --- |
| `colors` | Alone in its page, without signing in, with a job to follow. In the normal page of the site when a setting is only read there. |
| `shapes` | Alone in its page, without signing in, with a job to follow. In the normal page of the site when a setting is only read there. |
| `texts` | Alone in its page, without signing in, with a job to follow. In the normal page of the site when a setting is only read there. |
| `icons` | Alone in its page, without signing in, with a job to follow. In the normal page of the site when a setting is only read there. |
| `request` | In the normal page of the site: the user is signed in, and no job follows it |

## In every tab

| Name | Value | Needs | What it does |
| --- | --- | --- | --- |
| `request` | free text, 500 characters at most | `tab` = `request` | The theme wanted, in words. Free text, placed in the field: carried by the session of the embedded page, never by the address. Nothing is launched. Prepares a change, which the user may save. No page takes it yet: the warning `page.not_filled` names it, and you give the text to the user, who enters it. |
