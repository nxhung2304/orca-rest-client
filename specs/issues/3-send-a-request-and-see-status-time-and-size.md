## **Status:**
- Review: Approved
- PR: Ready for review ([#23](https://github.com/nxhung2304/orca-rest-client/pull/23))

## Metadata
- **Title:** Send a request and see status, time and size
- **Phase:** Phase 2: Send a request and read the response
- **Depends on:** #2
- **GitHub Issue:** #3

---

## Description
The first end-to-end slice: pick a method, type a URL, press Send; the worker runs `fetch` and the panel shows status, time and size.
Network failures show a clear error and the panel stays usable.

---

## Design
- `specs/rules/design.md` — Panel layout (URL row, Response area), Color rules (status tone), States

---

## Acceptance Criteria
- [x] The method select offers GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS
- [x] A GET to a URL returning 200 shows a status badge 200 (success tone), time in ms and size in bytes
- [x] Status badge tone: 2xx success, 3xx accent, 4xx warning, 5xx and network errors danger
- [x] While sending: spinner "Sending ...", a Cancel button, Send disabled; Cancel stops the request
- [x] Network down, unknown host and timeout each show a danger callout saying what failed and what to do; the next Send works
- [x] Before any send the response area shows "No response yet"
- [x] Worker tests against the local server cover 200, 404, 500, timeout and unknown host

---

## Implementation Checklist
- [x] Send request, result and error types in `src/protocol.ts`
- [x] Worker send handler: `fetch` with `AbortSignal.timeout`, measure time and decoded body size
- [x] Map fetch failures to error kinds: network, unknown host, timeout, cancelled
- [x] Panel URL row per design (method `Select`, URL `Input` filling the row, Send at the right edge)
- [x] Response area: status badge, time, size; idle, loading and error states
- [x] Cancel wired from the panel to the in-flight worker request
- [x] Worker tests with the #2 test server helper
- [ ] Log the worker's Node version once and record it in `specs/techstack.md` (techstack risk) — log added in `activate`; Orca 1.4.314 runs Node v24.23.0 (plugin log, 2026-12-20, already in `specs/techstack.md`). On Orca 1.4.248 testcases case 7 passed (Node v20.3.0 or later, `AbortSignal.any` present), but the exact version was not reported

---

## Flow Diagram
```
Panel [Send]
    → plugin.request(send, {method, url})
    → worker: fetch(url, {method, signal: AbortSignal.timeout(30000)})
        ├── response  → {status, timeMs, sizeBytes}
        └── failure   → {kind: network | unknownHost | timeout | cancelled, message}
    → panel renders status badge or error callout
```

---

## Out of Scope
- Response body and headers (#4)
- Timeout read from Orca Settings (#18); until then it is fixed at 30000 ms

---

## Notes
- Size is the decoded body size, not bytes on the wire; redirects are followed automatically
- Unknown host: built by mapping the fetch cause code `ENOTFOUND` to `unknownHost`.
- Checked in real Orca (testcases case 6, passed, 2026-12-20): with Wi-Fi off the mapping holds, so no extra mapping is needed.
- Cancel: built by passing the panel's `AbortSignal` to `plugin.request`. The worker fetch listens to `context.signal` combined with the timeout.
- Checked in real Orca (testcases case 2, passed, 2026-12-20): Cancel aborts the worker fetch, and the server sees the connection close right away.
- Decided by the owner (2026-12-20): failures outside the four kinds stay as they are in #3. A URL without a scheme and certificate errors move to #24.
- Decided by the owner (2026-12-20): after Cancel the panel keeps the neutral "Request cancelled" callout, so the user can see the request did not just fail to send.
