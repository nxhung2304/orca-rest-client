## **Status:**
- Review: Approved
- PR: Todo

## Metadata
- **Title:** Review and reopen request history
- **Phase:** Phase 5: Save and history
- **Depends on:** #14
- **GitHub Issue:** #17

---

## Description
Record every send in the History tab and let the user reopen a past request (PRD feature F10, priority P1).
This is the second task to cut if time runs short.

---

## Design
- `specs/rules/design.md` — Components per job (History table, Clear history button)

---

## Acceptance Criteria
- [ ] Each send adds a row with method, URL, status and time sent, newest first
- [ ] A send that failed (network, timeout) also adds a row, with "Error" as status
- [ ] Opening a row fills the Request section with `{{variables}}` unresolved
- [ ] "Clear history" removes every row
- [ ] Only the latest 200 entries are kept
- [ ] History contains no secret values
- [ ] History survives an Orca restart
- [ ] Worker tests cover the 200 limit, clear and the no-secret check

---

## Implementation Checklist
- [ ] `history` storage key in the worker storage module
- [ ] Worker appends an entry after each send and trims to 200
- [ ] History requests (list, clear) in `src/protocol.ts`
- [ ] History tab `Table` per design, with "Clear history"
- [ ] Open a row into the Request section
- [ ] Worker tests, including writing 200 entries (storage size risk)

---

## User Flow
```
History tab
    ├── click row → Request section (variables unresolved)
    └── [Clear history] → History tab (empty)
```

---

## Key Decisions
- **Store the request, not the response** — only method, URL, status, time and the unresolved request; keeps the stored value small

---

## Notes
- No documented size limit for one storage value; 200 entries is the test case (techstack risk)
- Failed sends recorded as "Error" is a proposal
