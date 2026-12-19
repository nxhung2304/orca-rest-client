## **Status:**
- Review: Approved
- PR: Todo

## Metadata
- **Title:** Edit request headers
- **Phase:** Phase 3: Build the request
- **Depends on:** #6
- **GitHub Issue:** #7

---

## Description
Add the Headers tab using the shared key/value editor from #6, with an on/off toggle per row.
Only enabled headers are sent.

---

## Design
- `specs/rules/design.md` — Components per job (Key/value lists)

---

## Acceptance Criteria
- [ ] The Headers tab lists headers with On, Key, Value columns
- [ ] Enabled headers are sent; disabled ones are not (checked against the local test server)
- [ ] An invalid header name or value is reported in the panel before sending, instead of failing inside the worker
- [ ] Header names are matched without regard to case when checking duplicates
- [ ] Worker tests cover enabled, disabled and invalid headers

---

## Implementation Checklist
- [ ] Add request headers (with enabled flag) to the send request in `src/protocol.ts`
- [ ] Headers tab reusing the shared key/value editor
- [ ] Pure validation of header names and values
- [ ] Worker sends only enabled headers
- [ ] Worker tests with the #2 test server echoing received headers

---

## Out of Scope
- Default headers from Orca Settings (#18)
- Authorization from the Auth tab and its override rule (#10)
