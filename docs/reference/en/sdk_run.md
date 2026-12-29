# sdk_run

[Tools reference](README.md) / [Game (advanced users)](game.md)

**Run the SDK of games**

Run a command of the installed SDK. list: its templates and kits. new: write the base project of a game in project. check: is the project right? demo: serve it; give the url to the user; it plays until stop, or until this program ends. result is the answer of the SDK, untouched: with ok false, code and error say why. A project keeps its version.

|  |  |
| --- | --- |
| Runs | On your machine, in the npm package |
| Scope of the key | None: works without a key |
| Cost | Free |
| Answer | At once |
| Effect | Writes |
| Called twice with the same arguments | Acts twice |
| Since version | 1.0.0 |
| SDK command it runs | `sdk list\|new\|check\|demo` |
| Need it answers | Install the SDK, then create, check and play a game on this computer. |

## Arguments

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `command` | `"list" \| "new" \| "check" \| "demo" \| "stop"` | yes | stop ends the demo of project, or every demo without it. |
| `project` | `string` | no | Absolute path of the folder of the game. Needed by new, check and demo. |
| `version` | `string` | no | Installed version. Left out: the one of the project, else the latest. Given: the project moves to it. |
| `mode` | `"dev" \| "web"` | no | demo. dev: with the debugger, F9. web: as in production. |
| `virtual_input` | `boolean` | no | new: adds the touch joypad. |

## Result

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| `version` | `string \| null` | yes |  |
| `result` | `object` | yes |  |
| `warnings` | `object[]` | yes | Advice. Never blocks. |
| `warnings[].code` | `string` | yes |  |
| `warnings[].message` | `string` | yes |  |
| `warnings[].how_to_fix` | `string` | yes |  |

## Errors

| Code | What to do |
| --- | --- |
| `validation.failed` | Correct the arguments listed in "fields" to match the input schema of the tool, then call it again. |
| `sdk.system_unsupported` | Tell the user that no version exists for this system yet. Do not look for another way: there is none. |
| `sdk.not_installed` | Ask the user whether to install it, with its size and its folder from sdk_list, then call sdk_download. |
| `sdk.command_failed` | Try once more. If it fails again, tell the user what the message says, and try another version of the SDK if they agree. |
| `file.write_failed` | Check that the disk has room left and that this folder can be written, or choose another folder, then call again. |

## Examples

### Create a game

Call:

```json
{
  "name": "sdk_run",
  "arguments": {
    "command": "new",
    "project": "/projects/castle"
  }
}
```

Result:

```json
{
  "version": "v1.2.0",
  "result": {
    "schema": "gripforge.sdk-new/1",
    "command": "new",
    "ok": true,
    "project": "/projects/castle/project.gripforge",
    "id": "castle",
    "kits": "$any",
    "options": []
  },
  "warnings": []
}
```

`$any` stands for any value.

### A project that is refused

Call:

```json
{
  "name": "sdk_run",
  "arguments": {
    "command": "check",
    "project": "/projects/castle"
  }
}
```

Result:

```json
{
  "version": "v1.2.0",
  "result": {
    "schema": "gripforge.sdk-check/1",
    "command": "check",
    "ok": false,
    "code": "project_refused",
    "error": "$any",
    "report": {
      "schema": "gripforge.build-report/1",
      "ok": false,
      "errors": 1,
      "warnings": 0,
      "issues": [
        {
          "level": "error",
          "code": "$any",
          "message": "$any"
        }
      ]
    }
  },
  "warnings": []
}
```

`$any` stands for any value.

### Play it

Call:

```json
{
  "name": "sdk_run",
  "arguments": {
    "command": "demo",
    "project": "/projects/castle"
  }
}
```

Result:

```json
{
  "version": "v1.2.0",
  "result": {
    "schema": "gripforge.sdk-play/1",
    "command": "demo",
    "ok": true,
    "project": "/projects/castle",
    "file": "project.gripforge",
    "outside": true,
    "mode": "dev",
    "script": "$any",
    "args": "$any",
    "url": "$any",
    "pid": "$any",
    "opened": null
  },
  "warnings": []
}
```

`$any` stands for any value.
