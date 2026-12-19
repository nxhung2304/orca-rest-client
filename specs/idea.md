# orca-rest-client

## Problem
- Testing an API while working in Orca means switching to another app (Postman, VS Code with Thunder Client, curl).
- The owner wants to test APIs directly inside Orca, in a plugin of their own.

## Users
- The owner: daily use, macOS, Orca 1.4.314.
- Other Orca users, through the public plugin catalog.

## Core job
- Send one HTTP request (method, URL, params, headers, body, auth, `{{variable}}` substitution) and read the response clearly inside Orca: status, time, size, body, headers.
- Collections, environments and history support this job. If time runs short, cut folders first, then history.

## Constraints
- Team: the owner plus Claude Code. No budget, no deadline.
- Runs on Orca 1.4.248 or newer, the first version with the Box layout component (Table needs 1.4.247). Raised from 1.4.247 on 2026-12-19 to use Box.
- Only the plugin worker can use the network; panel and custom-editor frames have none.
- Orca offers two panel kinds: `components` (Orca's built-in controls only, no custom HTML or CSS) and `html` (own HTML and CSS in a sandboxed frame). MVP uses a `components` panel in the right sidebar (decided by the owner).
- Capabilities: storage:own (collections, environments, history), secrets:own (secret values), settings:own (timeout, default headers).
- MVP request body types: JSON, raw, form-urlencoded. MVP auth: Bearer, Basic.
- Repo: github.com/nxhung2304/orca-rest-client (public). Push feature branches and draft PRs only.

## Non-goals
- Out of scope: scripting, request chaining, collection runner, WebSocket, gRPC.
- Out of scope: sync, team sharing, cloud accounts. Data stays on the user's machine.
- Later, not in MVP: GUI tests, cURL import, code snippets, Postman import, GraphQL.
- Later, not in MVP: OAuth2 and API key auth, multipart and file upload, cookie management, proxy and self-signed certificate settings.

## Success
- The owner tests APIs inside Orca for 2 weeks in a row without opening Postman or another app.
- Every MVP flow works in Orca: send, view response, save to a collection, switch environment, view history.
- `orca plugin check` passes and the plugin is published in the Orca catalog.
- No token or password is stored as plain text in storage or history.

## Assumptions
- History and collections store requests with `{{variable}}` unresolved, so secrets never reach storage.
- Requests are sent by the worker with Node's built-in fetch, which was confirmed to work in the worker.
- The plugin works on Orca 1.4.248, though it has only been tried on 1.4.314.
- Manifest `id` will be `rest-client` (the `orca-` id prefix is reserved), giving catalog id `nxhung2304.rest-client`; not yet checked against `orca plugin check`.

## Open questions
- Resolved: Thunder Client layout (docs.thunderclient.com/protocols/http). Request tabs: Query, Headers, Auth, Body, Tests, Pre Run; Query stays in sync with the URL. Response: status, size and time above the body; tabs Response, Headers, Cookies, Results, Docs. MVP keeps Query, Headers, Auth, Body and Response, Headers.
- Resolved: layout. MVP is a `components` sidebar panel; a request file opened in a custom editor is reconsidered after MVP. Background: the sidebar panel is narrow. A custom editor opens in the main editor tab (wider) and can call the worker with `plugin.request`, but it opens files by extension and uses an html frame, not `components`. Choose: sidebar panel only, or a request file (e.g. `.orcarest`) opened in a custom editor.
- Resolved: catalog rules (docs/reference/plugin-catalog.md, plugin-listing-policy.md). Ids starting `orca-` are reserved; catalog id is `<repo owner>.<manifest id>`, so no clash with arliber's plugin; a listed plugin must be free, must not use another product's name or brand, and must not collect user data. Avoid "Thunder Client" in the name.
- Testing on Orca 1.4.248: the release exists (stablyai/orca GitHub release v1.4.248, Orca-1.4.248-arm64-mac.zip). `scripts/orca-legacy.sh` backs up the Orca data folder, opens 1.4.248 and restores the backup; written and lint-checked, not yet run. Plan: test on 1.4.248 once before publishing.
