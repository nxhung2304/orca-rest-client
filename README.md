# orca-rest-client

An Orca plugin for testing HTTP APIs inside Orca: build a request, send it, read the response, and keep collections, environments and history.

Status: planning. Nothing is installable yet.

- Scope and features: [specs/prd.md](specs/prd.md)
- Tech stack: [specs/techstack.md](specs/techstack.md)
- Design rules: [specs/rules/design.md](specs/rules/design.md)
- Task order: [specs/story.md](specs/story.md)

Requires Orca 1.4.248 or newer.

## Local checks

Run every check before a merge or release (needs the `orca` CLI on PATH, plus Node and npm):

```sh
scripts/release-check.sh
```

It installs `typescript` on first run, then runs `orca plugin types .`, `tsc --noEmit`, `orca plugin test .` and `orca plugin check .`, and stops at the first failure with the step name. No internet is needed after the first install.
