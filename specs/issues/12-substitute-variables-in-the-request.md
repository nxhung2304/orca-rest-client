## **Status:**
- Review: Approved
- PR: Todo

## Metadata
- **Title:** Substitute variables in the request
- **Phase:** Phase 4: Environments and secrets
- **Depends on:** #11, #9, #10
- **GitHub Issue:** #12

---

## Description
Resolve `{{var}}` from the active environment in every part of the request, right before sending.
The panel shows the resolved URL and blocks Send when a variable is missing.

---

## Design
- `specs/rules/design.md` — Panel layout (Environment row), Environment and variables

---

## Acceptance Criteria
- [ ] Switching the active environment changes what `{{baseUrl}}` resolves to
- [ ] Substitution works in URL, query, headers, body (JSON, raw, form) and auth
- [ ] The preview next to the environment select shows the URL after substitution
- [ ] A missing variable turns the preview into the warning "Missing variable: <names>. Pick an environment or define it in Env." and disables Send
- [ ] A missing variable is never sent as literal `{{name}}`
- [ ] The request being edited keeps `{{var}}` unresolved; only the worker resolves, right before `fetch`
- [ ] Unit tests cover every request part, missing variables and repeated variables

---

## Implementation Checklist
- [ ] Pure resolver returning the resolved text and the list of missing names
- [ ] Apply the resolver to every request part in one place in the worker
- [ ] Resolved URL preview and missing-variable warning in the panel
- [ ] Disable Send while any variable is missing
- [ ] Unit and worker tests

---

## Flow Diagram
```
[Send] → worker
    → load active environment
    → resolve URL, query, headers, body, auth
        ├── missing names → error, no fetch
        └── all resolved  → fetch
```

---

## Key Decisions
- **Plain text replacement** — values go in as typed, with no JSON escaping inside the body; proposal

---

## Notes
- Secret values must show as `••••` in the preview; whichever of #12 and #13 is merged second connects the two
