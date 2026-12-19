## **Status:**
- Review: Approved
- PR: Todo

## Metadata
- **Title:** Send a JSON or raw body
- **Phase:** Phase 3: Build the request
- **Depends on:** #3
- **GitHub Issue:** #8

---

## Description
Add the Body tab with body types None, JSON and Raw.
Invalid JSON is caught before sending, and GET and HEAD never send a body.

---

## Design
- `specs/rules/design.md` — Components per job (Auth and Body type, Body editor)

---

## Acceptance Criteria
- [ ] Body type is picked with a horizontal radio group: None, JSON, Raw
- [ ] JSON sends `Content-Type: application/json`
- [ ] Invalid JSON is reported in the panel and Send is blocked until it is fixed
- [ ] Raw sends the text exactly as typed (whitespace and line endings kept)
- [ ] GET and HEAD send no body, whatever the body type
- [ ] A `Content-Type` typed in Headers overrides the automatic one
- [ ] Worker tests check the received body and Content-Type for each type

---

## Implementation Checklist
- [ ] Add body type and body text to the send request in `src/protocol.ts`
- [ ] Body tab: `RadioGroup` and an 8-row `Textarea`
- [ ] Pure JSON check returning the error message to show
- [ ] Worker builds the body and Content-Type, skipping the body for GET and HEAD
- [ ] Worker tests with the #2 test server echoing the request

---

## Out of Scope
- form-urlencoded (#9)
- Multipart and file upload (after MVP)

---

## Key Decisions
- **Typed Content-Type wins over the automatic one** — same rule as Authorization in #10; proposal, the PRD does not say

---

## Notes
- `fetch` may add `text/plain;charset=UTF-8` to a string body on its own; decide whether Raw keeps that or sends no Content-Type, and test it
