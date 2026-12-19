## **Status:**
- Review: Approved
- PR: Todo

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
- [ ] The method select offers GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS
- [ ] A GET to a URL returning 200 shows a status badge 200 (success tone), time in ms and size in bytes
- [ ] Status badge tone: 2xx success, 3xx accent, 4xx warning, 5xx and network errors danger
- [ ] While sending: spinner "Sending ...", a Cancel button, Send disabled; Cancel stops the request
- [ ] Network down, unknown host and timeout each show a danger callout saying what failed and what to do; the next Send works
- [ ] Before any send the response area shows "No response yet"
- [ ] Worker tests against the local server cover 200, 404, 500, timeout and unknown host

---

## Implementation Checklist
- [ ] Send request, result and error types in `src/protocol.ts`
- [ ] Worker send handler: `fetch` with `AbortSignal.timeout`, measure time and decoded body size
- [ ] Map fetch failures to error kinds: network, unknown host, timeout, cancelled
- [ ] Panel URL row per design (method `Select`, URL `Input` filling the row, Send at the right edge)
- [ ] Response area: status badge, time, size; idle, loading and error states
- [ ] Cancel wired from the panel to the in-flight worker request
- [ ] Worker tests with the #2 test server helper
- [ ] Log the worker's Node version once and record it in `specs/techstack.md` (techstack risk)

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
- How fetch reports "unknown host" vs "network down" (error cause code) is not yet confirmed; check against the real worker before mapping
- How the panel cancels an in-flight `plugin.request` is not yet confirmed in the Orca API; check before building Cancel
