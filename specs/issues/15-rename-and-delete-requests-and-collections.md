## **Status:**
- Review: Approved
- PR: Todo

## Metadata
- **Title:** Rename and delete requests and collections
- **Phase:** Phase 5: Save and history
- **Depends on:** #14
- **GitHub Issue:** #15

---

## Description
Rename and delete saved requests and collections from the Collections tab, completing PRD feature F7.

---

## Design
- `specs/rules/design.md` — Components per job (Collections), Color rules (danger for destructive actions)

---

## Acceptance Criteria
- [ ] A saved request can be renamed; the tree and the title row show the new name
- [ ] A collection can be renamed
- [ ] A saved request can be deleted
- [ ] A collection can be deleted after a confirmation that says how many requests it holds
- [ ] An empty name is rejected
- [ ] Deleting the request that is open in the Request section keeps its content there as an unsaved request
- [ ] Changes survive an Orca restart
- [ ] Worker tests cover rename and delete for both kinds

---

## Implementation Checklist
- [ ] Rename and delete requests in `src/protocol.ts`
- [ ] Worker handlers updating the `collections` tree
- [ ] Rename and delete actions in the Collections tab
- [ ] Confirmation before deleting a collection
- [ ] Handle the open request being deleted
- [ ] Worker tests

---

## Key Decisions
- **Confirm collection delete** — it removes many requests at once; the PRD only asks this for folders, so this is a proposal
- **Open request survives delete** — the user does not lose what is on screen; proposal
