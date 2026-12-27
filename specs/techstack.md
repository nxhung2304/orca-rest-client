# Tech stack: orca-rest-client

## Summary
| Area | Choice |
| --- | --- |
| Platform | Orca plugin, manifest format 2, `execution: "trusted-worker"`, `engines.orca >=1.4.248` (first release with `Box`), `pluginApi: 1` |
| UI | One `components` panel in the right sidebar (`src/panel.tsx`) |
| Language / build | TypeScript, no build step (Orca transpiles `.ts`/`.tsx`); no npm runtime dependencies |
| HTTP | Node built-in `fetch` in the worker |
| Data | `storage:own` (collections, environments, history), `secrets:own` (secret variables), `settings:own` (timeout, default headers) |
| Testing | `orca plugin test` (node:test + `orca/testing`) with a local `node:http` server; `orca plugin check` for the panel |
| Release | Manual: `scripts/release-check.sh`, `vX.Y.Z` tag on `main`, GitHub topic `orca-plugin`, community catalog; MIT license |

## Decisions

### Platform and UI (all features)
- Choice: a `components` sidebar panel; the worker is the only part with network access.
- Why: decided in idea.md; Orca's built-in controls follow the Orca theme with no CSS to maintain.
- Rejected: `html` panel (own HTML/CSS to maintain); a custom editor for request files (after MVP).

### Language and build (all features, F12)
- Choice: TypeScript with no build step; type-check with `tsc --noEmit` against `orca plugin types`; a shared `src/protocol.ts` declares `PluginRequests` for both panel and worker.
- Why: solo developer, no build output to commit; the shipped source is the readable source the listing policy asks for.
- Rejected: plain `.mjs` (no type checks across the panel–worker contract); esbuild bundle (extra step, no dependency to bundle).
- Limits: no `.tsx` in the worker; each transpiled file is at most 1 MiB.

### HTTP (F1, F4, F5, F6, F11)
- Choice: built-in `fetch`; timeout with `AbortSignal.timeout`; body read as a stream and stopped at 5 MB; `getSetCookie()` for Set-Cookie headers.
- Display: `CodeView` shows at most 64 KiB, so the panel shows the first 64 KiB and offers the full body (up to 5 MB) through `files.saveAs` (panel only, needs a click).
- Verified limits: one `plugin.request` answer is at most 1 MiB (Orca plugin docs; a 2 MB body failed in Orca during #4), so a 5 MB body does not pass in one answer. The worker keeps the body per panel and the panel fetches it in base64 parts of at most 512 KiB raw bytes right after the send result.
- Verified limits (read from Orca 1.4.320, not tried on 1.4.248): `CodeView.code` is at most 65,536 UTF-16 units; `files.saveAs` needs a press within 1 s on a control that has stayed unchanged for 500 ms.
- Why: least code that meets every acceptance criterion; `fetch` was confirmed to work in the worker.
- Rejected: `node:http`/`https` (manual gzip, redirects and timeout); axios/undici packages (dependencies).

### Data (F7, F8, F9, F10, F11)
- Storage keys: `collections` (one tree of collections, folders, requests), `environments` (non-secret values; secret variables listed by name with `secret: true`), `activeEnvironmentId`, `history` (latest 200, newest first), `schemaVersion`.
- Requests and history keep `{{var}}` unresolved; the worker resolves variables right before `fetch`.
- Secrets: key `env/<environmentId>/<variableName>`.
- Settings (`contributes.settings`): `requestTimeoutMs` (number, default 30000), `defaultHeaders` (string, one `Name: value` per line).
- Single writer: only the worker writes storage; the panel asks the worker and redraws on `storage.onDidChange`.
- Rejected: one key per request (multi-key writes with no transaction); request files in the repo (after MVP).

### Testing (F1–F11 acceptance criteria)
- Choice: `orca plugin test`; pure functions (query sync, substitution, auth, body) tested directly; worker handlers through `mockHost`/`mountWorker` against a local `node:http` server (no internet).
- Panel: `orca plugin check` renders it once; flows tried by hand in Orca, with `orca plugin shot` for screenshots.
- Rejected: manual only (encoding, base64 and secret leaks break silently); vitest (extra dependency).

### Release (F12)
- Choice: `scripts/release-check.sh` runs `tsc --noEmit`, `orca plugin test .` and `orca plugin check .`; tag `vX.Y.Z` on `main` after merge (the owner pushes tags); add the `orca-plugin` topic only when v0.1.0 meets every P0 criterion; MIT license; manifest `id: "rest-client"`, `publisher: "nxhung2304"`.
- Why: the community catalog lists the newest tag and a listed version can never change, so publishing early cannot be undone.
- Rejected: GitHub Actions (guess, medium confidence: the `orca` CLI ships with the app and is not available on CI, so CI could only run `tsc`).

## Constraints & risks
- (guess, medium) Worker Node version is not promised by Orca; the Electron bundled with 1.4.314 reports v24.23.0. `fetch` exists since Node 18, so risk is low.
- (guess, medium) No documented size limit for one storage value; test early with 200 history entries and a large collection.
- Size shown is the decoded body size, not bytes on the wire; redirects are followed automatically.
- Secrets fail when `secrets.protection` is `unavailable` (no OS key store); the panel must say so instead of saving the value in plain storage.
- The repo was renamed before its first listing; the community catalog holds renamed repositories only after they are listed, so this should not apply (guess, high).
- Test early: storage write/read round trip from the worker, `storage.onDidChange` reaching the panel, a 5 MB body fetched by the panel in parts and saved with `files.saveAs` (covered by tests with a mock host; not yet checked by hand in Orca).

## Open questions
- Exact behaviour of `components` controls in a narrow sidebar (Table `minWidth`, Tabs) is checked during plan-design.
