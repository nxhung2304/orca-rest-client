## **Status:**
- Review: Approved
- PR: Todo

## Metadata
- **Title:** Save a request to a collection and reopen it
- **Phase:** Phase 5: Save and history
- **Depends on:** #11, #9, #10
- **GitHub Issue:** #14

---

## Description
Save the current request into a collection from the Request title row, and reopen it from the Collections tab with every tab filled.
Saved requests survive an Orca restart.

---

## Design
- `specs/rules/design.md` — Panel layout (Title row), Components per job (Collections)

---

## Acceptance Criteria
- [ ] "Save to collection" in the title row saves the request under a name into a chosen collection; a new collection can be created there
- [ ] The Collections tab shows a tree: collection > request
- [ ] Opening a saved request fills method, URL, query, headers, body type and content, and auth
- [ ] Saving a request that was opened from a collection updates it instead of creating a copy
- [ ] Saved requests are still there after restarting Orca
- [ ] Saved requests keep `{{var}}` unresolved and contain no secret values
- [ ] The title row shows the name of the open request

---

## Implementation Checklist
- [ ] `collections` storage key (one tree) in the worker storage module
- [ ] Save, list and open requests in `src/protocol.ts`
- [ ] Save flow from the title row (name and collection)
- [ ] Collections tab with `Tree` and an Add collection button
- [ ] Open a request into the Request section
- [ ] Worker tests: round trip of a request with every tab filled, no secret in storage

---

## User Flow
```
Request section
    └── [Save to collection] → name + collection → Collections tab
Collections tab
    └── click request → Request section (every tab filled)
```

---

## Out of Scope
- Rename and delete (#15)
- Folders (#16)

---

## Notes
- No documented size limit for one storage value; test with a large collection early (techstack risk)
