## **Status:**
- Review: Approved
- PR: Todo

## Metadata
- **Title:** Configure timeout and default headers
- **Phase:** Phase 6: Settings and publish
- **Depends on:** #7
- **GitHub Issue:** #18

---

## Description
Add two Orca Settings entries, request timeout and default headers, and use them on the next request without reloading the plugin.

---

## Acceptance Criteria
- [ ] Orca Settings shows `requestTimeoutMs` (number, default 30000) and `defaultHeaders` (one `Name: value` per line)
- [ ] Changing the timeout applies to the next request
- [ ] Default headers are sent on every request
- [ ] A request header with the same name (any case) overrides a default header
- [ ] A malformed line in `defaultHeaders` is skipped and does not block sending
- [ ] The timeout error tells the user to raise the timeout in Settings
- [ ] Worker tests cover a changed timeout, default headers and the override

---

## Implementation Checklist
- [ ] `settings:own` and `contributes.settings` entries in the manifest
- [ ] Worker reads settings at send time, not once at start
- [ ] Pure parser for the `defaultHeaders` text
- [ ] Merge default headers at the lowest priority (see #10)
- [ ] Replace the fixed 30000 ms timeout from #3
- [ ] Worker tests

---

## Key Decisions
- **Priority: default headers < Auth tab < Headers rows** — a typed header always wins; proposal, matches #10
- **Skip malformed lines** — one bad line should not stop every request; proposal
