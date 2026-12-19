# Story

## Phase 1: Foundation
- [x] 1.1. Plugin loads in Orca with an empty panel
- [ ] 1.2. Local checks run with one command

## Phase 2: Send a request and read the response
- [ ] 2.1. Send a request and see status, time and size
- [ ] 2.2. Read response body and headers
- [ ] 2.3. Handle large response bodies

## Phase 3: Build the request
- [ ] 3.1. Edit query params synced with the URL
- [ ] 3.2. Edit request headers
- [ ] 3.3. Send a JSON or raw body
- [ ] 3.4. Send a form-urlencoded body
- [ ] 3.5. Authenticate with Bearer or Basic

## Phase 4: Environments and secrets
- [ ] 4.1. Create environments and pick the active one
- [ ] 4.2. Substitute variables in the request
- [ ] 4.3. Keep secret variables in secret storage

## Phase 5: Save and history
- [ ] 5.1. Save a request to a collection and reopen it
- [ ] 5.2. Rename and delete requests and collections
- [ ] 5.3. Organise requests into folders
- [ ] 5.4. Review and reopen request history

## Phase 6: Settings and publish
- [ ] 6.1. Configure timeout and default headers
- [ ] 6.2. Ready for the Orca catalog

## Task notes
- 1.1: `orca-plugin.json` (id `rest-client`, `engines.orca >=1.4.248`), `components` panel in the sidebar, `tsconfig`, MIT license, placeholder README; `orca plugin check` and `tsc --noEmit` pass.
- 1.2: `scripts/release-check.sh` (tsc, `orca plugin test`, `orca plugin check`) and a local `node:http` test server helper.
- 2.1: method select (7 methods), URL, Send; worker `fetch`; status, time, size; clear errors for network down, unknown host, timeout. Also confirm the worker's Node version (techstack risk).
- 2.2: JSON body pretty-printed, other bodies as-is, response Headers tab.
- 2.3: keep up to 5 MB, show the first 64 KiB with a notice, Save to file. Also test a 5 MB body through `plugin.request` (techstack risk).
- 3.1: shared Table + form key/value editor; two-way sync with the URL; special characters encoded.
- 3.2: headers with on/off per row.
- 3.3: JSON (syntax error reported before sending) and raw; no body for GET and HEAD.
- 3.4: form-urlencoded body reusing the key/value editor.
- 3.5: Auth tab; a typed Authorization header overrides it.
- 4.1: worker storage layer (single writer, `schemaVersion`), Env tab, environment select under the method; survives restart. Also test that `storage.onDidChange` reaches the panel (techstack risk).
- 4.2: `{{var}}` in URL, query, headers, body, auth; resolved URL preview; missing variable named and Send disabled.
- 4.3: `secrets:own`, shown as `••••`, never in storage, history or collections; warning when the OS key store is unavailable.
- 5.1: Collections tab; save and reopen a request with every tab filled; survives restart.
- 5.3: create, rename, delete (with confirmation) folders; move a request into a folder. First to cut if time runs short.
- 5.4: one row per send, reopen with variables unresolved, clear all, keep the latest 200. Second to cut.
- 6.1: two Orca Settings entries; the next request uses the new values.
- 6.2: README for new users (install, usage, screenshots); `orca plugin check` clean.

## Dependencies
| Task | Blocked by |
| :--- | :--- |
| 1.2 | 1.1 |
| 2.1 | 1.2 |
| 2.2 | 2.1 |
| 2.3 | 2.2 |
| 3.1 | 2.1 |
| 3.2 | 3.1 |
| 3.3 | 2.1 |
| 3.4 | 3.1, 3.3 |
| 3.5 | 3.2 |
| 4.1 | 3.1 |
| 4.2 | 4.1, 3.4, 3.5 |
| 4.3 | 4.1 |
| 5.1 | 4.1, 3.4, 3.5 |
| 5.2 | 5.1 |
| 5.3 | 5.2 |
| 5.4 | 5.1 |
| 6.1 | 3.2 |
| 6.2 | 2.3, 4.2, 4.3, 5.2, 6.1 |

## Coverage
| Feature | Tasks |
| :--- | :--- |
| F1 | 2.1, 6.1 |
| F2 | 3.1 |
| F3 | 3.2, 6.1 |
| F4 | 3.3, 3.4 |
| F5 | 3.5 |
| F6 | 2.1, 2.2, 2.3 |
| F7 | 5.1, 5.2 |
| F8 | 5.3 |
| F9 | 4.1, 4.2, 4.3 |
| F10 | 5.4 |
| F11 | 6.1 |
| F12 | 1.1, 1.2, 6.2 |

## Checklist (kiểm tay, không phải issue)
- Run `scripts/orca-legacy.sh backup`, `open`, `restore` to try the plugin on Orca 1.4.248 before publishing.
- When every P0 criterion passes: tag `v0.1.0` on `main`, then add the `orca-plugin` GitHub topic (owner pushes; remote write).
- Use the plugin daily for 2 weeks (PRD success criterion).
