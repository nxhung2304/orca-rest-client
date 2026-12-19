## **Status:**
- Review: Approved
- PR: Todo

## Metadata
- **Title:** Authenticate with Bearer or Basic
- **Phase:** Phase 3: Build the request
- **Depends on:** #7
- **GitHub Issue:** #10

---

## Description
Add the Auth tab with types None, Bearer and Basic, which builds the `Authorization` header.
An Authorization header typed in Headers overrides the Auth tab.

---

## Design
- `specs/rules/design.md` — Components per job (Auth and Body type; token and password fields)

---

## Acceptance Criteria
- [ ] Auth type is picked with a horizontal radio group: None, Bearer, Basic
- [ ] Bearer sends `Authorization: Bearer <token>`
- [ ] Basic sends `Authorization: Basic <base64 of user:pass>`, correct for non-ASCII characters (UTF-8)
- [ ] Token and password fields hide their value
- [ ] An enabled Authorization header in Headers overrides the Auth tab; a disabled one does not
- [ ] The override matches the header name without regard to case
- [ ] Unit tests cover Bearer, Basic (ASCII and non-ASCII) and the override rule

---

## Implementation Checklist
- [ ] Add auth type and values to the send request in `src/protocol.ts`
- [ ] Auth tab with `RadioGroup` and `Input type="password"` fields
- [ ] Pure function that builds the Authorization header
- [ ] Merge auth into the headers before sending, applying the override rule
- [ ] Unit and worker tests

---

## Flow Diagram
```
headers to send =
    default headers (#18)          lowest
    → Auth tab Authorization
    → enabled Headers rows         highest (same name, any case, replaces)
```

---

## Out of Scope
- OAuth2 and API key auth (after MVP)

---

## Notes
- Where default headers from #18 sit in this order is a proposal; #18 confirms it
