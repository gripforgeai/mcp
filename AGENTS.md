# Instructions for AI agents

Read this file in full before you change anything, then [CONTRIBUTING.md](CONTRIBUTING.md) for the
workflow.

## This repository is public

Everything you commit is public **and permanent**: file contents, file names, commit messages, branch
names, pull request text, and the name and e-mail address of the author and of the committer. A later
commit does not erase it.

Never write here:

- anything about how GripForge is built or run: private repositories, machines, internal addresses,
  development hosts, server settings, suppliers, internal routes or permission names;
- a name, an account or an e-mail address of a person;
- a path of your machine, a key, a token, even an expired one;
- a text copied from an internal document. Write public documentation from scratch.

Before your first commit in a clone, set `git config user.email` to the `noreply` address of the GitHub
account, then check with `git log --format='%ae %ce' origin/main..`: no check of this repository reads it.

`npm run guard:public` refuses what it can recognise. It is an **allow list**
([tools/public-allow.json](tools/public-allow.json)): a new host, repository, environment variable or
root file is refused until it is added there. Adding an entry is a decision to make it public: explain
it in the pull request. The guard cannot understand meaning, so a green guard does not replace reading
your own diff.

## State of the project

The repository is being rebuilt. The tools of version 1.0.0 are declared as stable: the server that comes with that
version answers each of them, and its tests play the examples of the contract. The local program is there too: it
passes calls on, sends files, saves assets, and installs and runs the SDK of games. **Version 1.0.0 is not out yet**, neither the package nor the
server. Do not document, announce or imply a feature that is not in the code. A tool declared as planned appears in
the reference, marked as such.

## Where things live

| Path                                               | Role                                                                                                                       |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| [contract](contract/README.md)                     | What the tools are. Data only: the single source.                                                                          |
| [generated](generated/README.md)                   | Written from the contract by `npm run gen`. Never edited.                                                                  |
| [docs](docs/README.md)                             | The reference of the tools and the recipes, also written by `npm run gen`, and design notes.                               |
| [plugin](plugin/README.md)                         | A plugin with one skill per recipe, written by `npm run gen`. Never edited.                                                |
| [packages/contract](packages/contract/README.md)   | Reads and checks the contract.                                                                                             |
| [packages/core](packages/core/README.md)           | Code shared by the programs: settings, the only HTTP client, errors.                                                       |
| [packages/mcp](packages/mcp/README.md)             | The only package meant for npm: the program an agent starts.                                                               |
| [apps/studio-window](apps/studio-window/README.md) | The program that opens a studio page in its own window. In Rust, built alone.                                              |
| [apps/explorer](apps/explorer/README.md)           | The page that shows the tools to a person. It holds a third-party tool in a closed frame, and installs alone.              |
| [tools](tools/README.md)                           | Checks. One file per check, `gen`, `bundle`, which writes what npm gets, and `zip`, the program with all its dependencies. |
| [test](test/README.md)                             | Tests of the packages and of the checks.                                                                                   |

## Rules

- **One pull request = one feature, its tests and its documentation.** Write the failing test first.
- **Look for what exists before you write.** No duplicate, no copy of another repository.
- **One `README.md` per folder**, in English then French. `npm run guard:readme` checks it, and checks
  that links lead somewhere. `README` and `CONTRIBUTING` exist in both languages: change both.
- **Never edit a generated file**: change the contract, then run `npm run gen`. Same thing for a merge conflict.
- **Tests reach nothing.** No outgoing connection, no key, no paid call. See
  [test/support](test/support/README.md).
- **The key goes to one place.** Every request goes through the HTTP client of `packages/core`, and no message
  quotes an exception: see [its README](packages/core/README.md).
- **Dependencies are pinned** to an exact version, the lock file is committed, and nothing runs at
  install time: `.npmrc` turns install scripts off. npm then also ignores `pre…` and `post…` scripts, such as
  `pretest`: write the whole command in one script.
- **No path climbs several folders** in code. Import another package by its name, and a check from a
  test with `#tools/…`.
- **You do not publish, tag, merge or force-push**, and you do not skip a hook or a check.

## Change the studio window

[apps/studio-window](apps/studio-window/README.md) is in Rust and `npm run check` does not build it. From its folder,
run `cargo fmt --check`, `cargo clippy --locked --all-targets -- -D warnings` and `cargo test --locked`. An address
holds a token: it goes through the pipe to the browser, and never in an argument, a message or a variable.

## Change the explorer

[apps/explorer](apps/explorer/README.md) is not a workspace: run `npm ci` in its folder too, then `npm run explorer:test`
and `npm run explorer:trial` from the root. Its third-party tool stays in that folder, in its closed frame: never import
it elsewhere, never give the frame the key or a token, and never widen its `sandbox` or its policy without the trial
that proves it is still closed.

## Add a tool

1. Prove the need: a page of [studios.json](contract/studios.json) or a need of
   [needs.json](contract/needs.json). Otherwise, stop: no declaration, even as planned.
2. Write `contract/tools/<category>/<name>.tool.json`, with at least one example, following
   [contract/schema](contract/schema/README.md). Its `availability` is `planned` until GripForge serves it.
3. Run `npm run gen` until the contract is accepted, then `npm run check`. Commit what was generated.
   A `local` tool is then written in [packages/mcp/src/local](packages/mcp/src/local/README.md), in the same pull request.
4. Add the tool to the `README.md` of its category, and open the pull request here.
5. Once it is served, a second pull request sets it to `stable` and takes its name out of
   [tools/contract-awaited.json](tools/contract-awaited.json) if it is there.

## Add or change a recipe

A recipe says how several tools go together: [contract/guides](contract/guides/README.md). Write
`contract/guides/<id>.guide.json` in both languages, then name its `doc_id` (`mcp/guides/<id>`): in the description of the
tools by which the task starts, and in the list of the instructions once those tools are served. Then run
`npm run gen`: it writes its pages and its skill. Keep a description short, and put the detail of a task in its recipe: what
leaves a description must be in the recipe it names.

## Before you say it is done

Run `npm run check`, read your whole diff once more as a stranger would, and report what you did not
run or could not verify.
