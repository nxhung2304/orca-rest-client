## **Status:**
- Review: Approved
- PR: Ready for review ([#25](https://github.com/nxhung2304/orca-rest-client/pull/25))

## Metadata
- **Title:** Read response body and headers
- **Phase:** Phase 2: Send a request and read the response
- **Depends on:** #3
- **GitHub Issue:** #4

---

## Description
Show the response body and response headers under the status line, in tabs Response | Headers.
JSON bodies are pretty-printed; anything else is shown exactly as received.

---

## Design
- `specs/rules/design.md` — Panel layout (Response area), Components per job (Response body, Response headers)

---

## Acceptance Criteria
- [ ] A JSON response body is pretty-printed in a code view with JSON highlighting, line numbers and wrap
- [ ] Any other body is shown as-is
- [ ] A body labelled JSON but not valid JSON is shown as-is without an error
- [ ] The Headers tab lists every response header, values shown as code
- [ ] Several `Set-Cookie` headers each appear as their own entry
- [ ] An empty body (e.g. 204, HEAD) shows an empty state, not an error
- [ ] Worker tests cover a JSON body, a text body, an empty body and multiple `Set-Cookie`

---

## Implementation Checklist
- [ ] Extend the send result in `src/protocol.ts` with body text and a header list
- [ ] Worker reads the body as text and collects headers, using `getSetCookie()` for `Set-Cookie`
- [ ] Pure function that decides JSON and pretty-prints, falling back to the raw text
- [ ] Response tab with `CodeView` (`language="json"` only for JSON)
- [ ] Headers tab with `KeyValue` and `code` values
- [ ] Worker and pure-function tests

---

## Out of Scope
- The 64 KiB display cap, 5 MB limit and Save to file (#5)

---

## Key Decisions
- **JSON detected by `Content-Type`** (`application/json` or `+json`) — a text body that happens to parse as JSON is still shown as-is; proposal, confirm during review
- **Long headers are cut to fit Orca** — a header name or value over 1,024 characters is cut to 1,024 ending in `…`, and over 200 headers shows the first 199 plus a "More headers: N not shown" row; Orca 1.4.314 replaces the whole list with a placeholder past these limits (owner approved 2026-12-20, after manual case 9 failed)
