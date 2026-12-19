## **Status:**
- Review: Approved
- PR: Todo

## Metadata
- **Title:** Organise requests into folders
- **Phase:** Phase 5: Save and history
- **Depends on:** #15
- **GitHub Issue:** #16

---

## Description
Add folders inside a collection so related requests can be grouped (PRD feature F8, priority P1).
This is the first task to cut if time runs short.

---

## Design
- `specs/rules/design.md` — Components per job (Collections: collection > folder > request, Add folder button)

---

## Acceptance Criteria
- [ ] A folder can be created inside a collection with the Add folder button
- [ ] A folder can be renamed
- [ ] Deleting a folder asks for confirmation that says how many requests it holds
- [ ] A request can be moved into a folder and back to the collection root
- [ ] The tree shows collection > folder > request
- [ ] Folders and their requests survive an Orca restart
- [ ] Worker tests cover create, rename, delete and move

---

## Implementation Checklist
- [ ] Folder nodes in the `collections` tree data
- [ ] Folder and move requests in `src/protocol.ts`
- [ ] Worker handlers for create, rename, delete and move
- [ ] Add folder button and folder actions in the Collections tab
- [ ] Move action for a request
- [ ] Worker tests

---

## Key Decisions
- **One folder level** — the design tree is collection > folder > request; no folders inside folders; proposal
- **Deleting a folder deletes its requests** — the confirmation says so; proposal

---

## Notes
- If the stored tree shape changes from #14, bump `schemaVersion` and migrate existing data
