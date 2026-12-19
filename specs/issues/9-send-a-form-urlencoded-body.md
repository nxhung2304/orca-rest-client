## **Status:**
- Review: Approved
- PR: Todo

## Metadata
- **Title:** Send a form-urlencoded body
- **Phase:** Phase 3: Build the request
- **Depends on:** #6, #8
- **GitHub Issue:** #9

---

## Description
Add a Form body type that edits fields with the shared key/value editor from #6 and sends them as `application/x-www-form-urlencoded`.

---

## Design
- `specs/rules/design.md` — Components per job (Key/value lists, Auth and Body type)

---

## Acceptance Criteria
- [ ] The body type radio group gains a Form option
- [ ] Fields `a=1`, `b=2` are sent as `a=1&b=2` with `Content-Type: application/x-www-form-urlencoded`
- [ ] Disabled fields are not sent
- [ ] Special characters in keys and values are encoded
- [ ] Switching body type and back keeps what was typed for each type while the request is open
- [ ] GET and HEAD still send no body
- [ ] Worker tests check the received body and Content-Type

---

## Implementation Checklist
- [ ] Add form fields to the body in `src/protocol.ts`
- [ ] Form option in the Body tab reusing the shared key/value editor
- [ ] Pure function that encodes enabled fields
- [ ] Worker sends the encoded body with the form Content-Type
- [ ] Unit and worker tests

---

## Key Decisions
- **Content kept per body type** — switching type does not wipe the other types' content; proposal

---

## Notes
- Standard form encoding writes a space as `+`; the test should expect that
